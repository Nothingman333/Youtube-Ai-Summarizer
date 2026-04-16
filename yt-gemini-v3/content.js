// YouTube Content Script - Enhanced with Transcript, Multi-AI Support, Error Handling

(function () {
  'use strict';

  let buttonInjected = false;
  let currentUrl = location.href;
  let transcriptCache = null;

  // Get video URL
  function getVideoUrl() {
    return window.location.href;
  }

  // Extract video ID
  function getVideoId() {
    const match = window.location.href.match(/(?:youtu\.be\/|youtube\.com\/(?:.*v=|.*\/))([\w-]+)/);
    return match ? match[1] : null;
  }

  // Fetch YouTube transcript
  async function fetchTranscript(videoId) {
    if (transcriptCache && transcriptCache.videoId === videoId) {
      return transcriptCache.text;
    }

    try {
      // Try to find transcript in page data
      const playerResponse = window.ytInitialPlayerResponse || 
                             JSON.parse(document.querySelector('#player-response')?.textContent || '{}');
      
      if (playerResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks?.length > 0) {
        const tracks = playerResponse.captions.playerCaptionsTracklistRenderer.captionTracks;
        const track = tracks.find(t => t.languageCode.includes('en')) || tracks[0];
        
        if (track) {
          const response = await fetch(track.baseUrl);
          const xmlText = await response.text();
          const parser = new DOMParser();
          const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
          
          const captions = xmlDoc.querySelectorAll('text');
          const transcript = Array.from(captions).map(cap => {
            const text = cap.textContent.replace(/\n/g, ' ').trim();
            const start = cap.getAttribute('start') || '0';
            const mins = Math.floor(parseFloat(start) / 60);
            const secs = Math.floor(parseFloat(start) % 60);
            return `[${mins}:${secs.toString().padStart(2, '0')}] ${text}`;
          }).join('\n');
          
          transcriptCache = { videoId, text: transcript };
          return transcript;
        }
      }
    } catch (e) {
      console.warn('[Transcript] Auto-fetch failed:', e);
    }

    // Fallback: Try to extract from UI elements
    try {
      const transcriptPanel = document.querySelector('ytd-transcript-panel-renderer');
      if (transcriptPanel) {
        const cues = transcriptPanel.querySelectorAll('ytd-transcript-cue-renderer');
        const transcript = Array.from(cues).map(cue => {
          const text = cue.querySelector('#text')?.textContent || '';
          const time = cue.querySelector('.cue-start-time')?.textContent || '';
          return `[${time}] ${text}`;
        }).join('\n');
        
        if (transcript) {
          transcriptCache = { videoId, text: transcript };
          return transcript;
        }
      }
    } catch (e) {
      console.warn('[Transcript] UI extraction failed:', e);
    }

    return null;
  }

  // Open AI platform with summary request
  async function openAIWithSummary(aiPlatform = 'gemini') {
    const videoUrl = getVideoUrl();
    const videoId = getVideoId();
    
    // Load settings from storage
    const settings = await chrome.storage.local.get(['userSettings', 'promptTemplate', 'customPromptText']);
    const userSettings = settings.userSettings || { autoTranscript: true, language: 'en' };
    const template = settings.promptTemplate || 'summary';
    
    // Build prompt based on template
    const prompts = {
      summary: {
        en: `Summarize this YouTube video concisely:\n• Main topic and key points\n• Important takeaways\n• Keep it brief (3-5 bullet points)`,
        tr: `Bu YouTube videosunu kısaca özetle:\n• Ana konu ve önemli noktalar\n• Önemli çıkarımlar\n• Kısa tut (3-5 madde)`
      },
      detailed: {
        en: `Provide a comprehensive analysis of this YouTube video:\n• Detailed summary of each section\n• Key arguments and evidence\n• Context and background information\n• Critical insights and implications`,
        tr: `Bu YouTube videosunun kapsamlı analizini sağla:\n• Her bölümün detaylı özeti\n• Ana argümanlar ve kanıtlar\n• Bağlam ve arka plan bilgisi\n• Kritik içgörüler ve sonuçlar`
      },
      timestamps: {
        en: `Create a timestamped outline of this YouTube video:\n• List key moments with timestamps\n• Brief description of each section\n• Highlight important quotes or revelations`,
        tr: `Bu YouTube videosunun zaman damgalı ana hatlarını oluştur:\n• Anahtar anları zaman damgalarıyla listele\n• Her bölümün kısa açıklaması\n• Önemli alıntıları vurgula`
      },
      quiz: {
        en: `Based on this YouTube video, create a quiz:\n• 5-10 questions covering key concepts\n• Include answer key with explanations\n• Mix of multiple choice and open-ended questions`,
        tr: `Bu YouTube videosuna dayanarak bir quiz oluştur:\n• Anahtar kavramları kapsayan 5-10 soru\n• Açıklamalı cevap anahtarı dahil`
      }
    };

    let basePrompt = prompts[template]?.[userSettings.language] || prompts.summary.en;
    
    // Use custom prompt if available
    if (template === 'custom' && settings.customPromptText) {
      basePrompt = settings.customPromptText;
    }

    // Fetch transcript if enabled
    let transcript = '';
    if (userSettings.autoTranscript) {
      transcript = await fetchTranscript(videoId);
      if (transcript) {
        basePrompt += `\n\nVideo Transcript:\n${transcript}`;
      }
    }

    const fullPrompt = `${basePrompt}\n\nVideo URL: ${videoUrl}`;

    // Platform URLs
    const platformUrls = {
      gemini: 'https://gemini.google.com/app',
      claude: 'https://claude.ai/',
      chatgpt: 'https://chat.openai.com/',
      notebooklm: 'https://notebooklm.google.com/'
    };

    // Save to storage for the target platform
    await chrome.storage.local.set({
      pendingAction: {
        action: 'summarize',
        aiPlatform: aiPlatform,
        videoUrl: videoUrl,
        videoId: videoId,
        prompt: fullPrompt,
        transcript: transcript,
        settings: userSettings,
        timestamp: Date.now()
      }
    });

    // Open the AI platform
    window.open(platformUrls[aiPlatform] || platformUrls.gemini, '_blank');
  }

  // Create enhanced summarize button with dropdown
  function createSummarizeButton() {
    const container = document.createElement('div');
    container.id = 'gemini-summarize-container';
    container.style.cssText = 'position: relative; display: inline-flex; align-items: center;';

    // Main button
    const btn = document.createElement('button');
    btn.id = 'gemini-summarize-btn';
    btn.innerHTML = `
      <span class="gem-icon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L13.5 8.5L20 7L15.5 12L20 17L13.5 15.5L12 22L10.5 15.5L4 17L8.5 12L4 7L10.5 8.5L12 2Z" fill="currentColor"/>
        </svg>
      </span>
      <span class="gem-text">Summarize</span>
      <span class="dropdown-arrow">▼</span>
    `;

    // Dropdown menu
    const dropdown = document.createElement('div');
    dropdown.id = 'summarize-dropdown';
    dropdown.className = 'dropdown-hidden';
    dropdown.innerHTML = `
      <div class="dropdown-item" data-ai="gemini">✨ Gemini</div>
      <div class="dropdown-item" data-ai="claude">🎭 Claude</div>
      <div class="dropdown-item" data-ai="chatgpt">🤖 ChatGPT</div>
      <div class="dropdown-item" data-ai="notebooklm">📓 NotebookLM</div>
      <div class="dropdown-divider"></div>
      <div class="dropdown-item" id="open-settings">⚙️ Settings</div>
    `;

    // Button click - use default AI
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const settings = await chrome.storage.local.get(['aiPlatform']);
      const aiPlatform = settings.aiPlatform || 'gemini';
      await openAIWithSummary(aiPlatform);
    });

    // Show dropdown on arrow click
    const arrow = btn.querySelector('.dropdown-arrow');
    arrow.addEventListener('click', async (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('dropdown-hidden');
    });

    // Dropdown item clicks
    dropdown.querySelectorAll('.dropdown-item[data-ai]').forEach(item => {
      item.addEventListener('click', async (e) => {
        e.stopPropagation();
        const aiPlatform = item.dataset.ai;
        dropdown.classList.add('dropdown-hidden');
        await openAIWithSummary(aiPlatform);
      });
    });

    // Settings click
    dropdown.querySelector('#open-settings')?.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.add('dropdown-hidden');
      // Open popup or show settings modal
      alert('Click the extension icon to access full settings!');
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', () => {
      dropdown.classList.add('dropdown-hidden');
    });

    container.appendChild(btn);
    container.appendChild(dropdown);

    return container;
  }

  function injectButton() {
    if (document.getElementById('gemini-summarize-container')) return;

    const likeButton = document.querySelector(
      '#segmented-like-button, ytd-segmented-like-dislike-button-renderer, #top-level-buttons-computed'
    );
    if (!likeButton) return;

    const btnContainer = createSummarizeButton();
    likeButton.insertAdjacentElement('afterend', btnContainer);

    // Ko-fi button
    if (!document.getElementById('gemini-kofi-inline')) {
      const kofi = document.createElement('a');
      kofi.id = 'gemini-kofi-inline';
      kofi.href = 'https://ko-fi.com/W7W2DP17Q';
      kofi.target = '_blank';
      kofi.rel = 'noopener noreferrer';
      kofi.title = 'Support on Ko-fi ☕';
      kofi.innerHTML = '☕';
      btnContainer.insertAdjacentElement('afterend', kofi);
    }

    buttonInjected = true;
  }

  function tryInject() {
    if (location.pathname === '/watch') {
      injectButton();
    }
  }

  // Optimized observer
  const observer = new MutationObserver(() => {
    if (location.href !== currentUrl) {
      currentUrl = location.href;
      buttonInjected = false;
      transcriptCache = null;
    }
    if (!buttonInjected || !document.getElementById('gemini-summarize-container')) {
      tryInject();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

  tryInject();

  window.addEventListener('yt-navigate-finish', () => {
    buttonInjected = false;
    transcriptCache = null;
    setTimeout(tryInject, 500);
    setTimeout(tryInject, 1500);
  });

  // Listen for messages from popup
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'getTranscript') {
      const videoId = getVideoId();
      fetchTranscript(videoId).then(transcript => {
        sendResponse({ transcript });
      });
      return true; // Keep channel open for async response
    }
  });

})();
