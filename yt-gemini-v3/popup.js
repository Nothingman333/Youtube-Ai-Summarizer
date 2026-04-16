// Popup Script - YouTube AI Summarize Pro

(function() {
  'use strict';

  // State
  let currentAI = 'gemini';
  let currentTemplate = 'summary';
  let settings = {
    autoTranscript: true,
    includeStyle: false,
    saveHistory: true,
    language: 'en'
  };

  // Prompt templates
  const PROMPT_TEMPLATES = {
    summary: {
      en: `Summarize this YouTube video concisely. Include:\n• Main topic and key points\n• Important takeaways\n• Keep it brief (3-5 bullet points)`,
      tr: `Bu YouTube videosunu kısaca özetle. Şunları dahil et:\n• Ana konu ve önemli noktalar\n• Önemli çıkarımlar\n• Kısa tut (3-5 madde)`
    },
    detailed: {
      en: `Provide a comprehensive analysis of this YouTube video:\n• Detailed summary of each section\n• Key arguments and evidence\n• Context and background information\n• Critical insights and implications\n• Write in ${settings.language === 'tr' ? 'Turkish' : 'English'}`,
      tr: `Bu YouTube videosunun kapsamlı analizini sağla:\n• Her bölümün detaylı özeti\n• Ana argümanlar ve kanıtlar\n• Bağlam ve arka plan bilgisi\n• Kritik içgörüler ve sonuçlar`
    },
    timestamps: {
      en: `Create a timestamped outline of this YouTube video:\n• List key moments with timestamps\n• Brief description of each section\n• Highlight important quotes or revelations\n• Organize by topic/section`,
      tr: `Bu YouTube videosunun zaman damgalı ana hatlarını oluştur:\n• Anahtar anları zaman damgalarıyla listele\n• Her bölümün kısa açıklaması\n• Önemli alıntıları veya açıklamaları vurgula\n• Konu/bölüme göre düzenle`
    },
    quiz: {
      en: `Based on this YouTube video, create a quiz:\n• 5-10 questions covering key concepts\n• Include answer key with explanations\n• Mix of multiple choice and open-ended questions\n• Difficulty levels: easy, medium, hard`,
      tr: `Bu YouTube videosuna dayanarak bir quiz oluştur:\n• Anahtar kavramları kapsayan 5-10 soru\n• Açıklamalı cevap anahtarı dahil\n• Çoktan seçmeli ve açık uçlu soru karışımı\n• Zorluk seviyeleri: kolay, orta, zor`
    },
    custom: {
      en: `Analyze this YouTube video with the following focus:`,
      tr: `Bu YouTube videosunu aşağıdaki odakla analiz et:`
    }
  };

  // DOM Elements
  const aiOptions = document.querySelectorAll('.ai-option');
  const templateOptions = document.querySelectorAll('.template-option');
  const toggleTranscript = document.getElementById('toggle-transcript');
  const toggleStyle = document.getElementById('toggle-style');
  const toggleHistory = document.getElementById('toggle-history');
  const languageSelect = document.getElementById('language-select');
  const historyList = document.getElementById('history-list');
  const clearHistoryBtn = document.getElementById('clear-history');
  const summarizeBtn = document.getElementById('summarize-btn');
  const openSettingsBtn = document.getElementById('open-settings');

  // Initialize
  async function init() {
    await loadSettings();
    setupEventListeners();
    await loadHistory();
  }

  // Load settings from storage
  async function loadSettings() {
    try {
      const result = await chrome.storage.local.get(['aiPlatform', 'promptTemplate', 'userSettings']);
      
      if (result.aiPlatform) {
        currentAI = result.aiPlatform;
        updateAISelection(currentAI);
      }
      
      if (result.promptTemplate) {
        currentTemplate = result.promptTemplate;
        updateTemplateSelection(currentTemplate);
      }
      
      if (result.userSettings) {
        settings = { ...settings, ...result.userSettings };
        applySettings();
      }
    } catch (e) {
      console.error('[Popup] Error loading settings:', e);
    }
  }

  // Save settings to storage
  async function saveSettings() {
    try {
      await chrome.storage.local.set({
        aiPlatform: currentAI,
        promptTemplate: currentTemplate,
        userSettings: settings
      });
    } catch (e) {
      console.error('[Popup] Error saving settings:', e);
    }
  }

  // Update AI selection UI
  function updateAISelection(ai) {
    aiOptions.forEach(option => {
      option.classList.toggle('active', option.dataset.ai === ai);
      const input = option.querySelector('input');
      if (input) input.checked = option.dataset.ai === ai;
    });
  }

  // Update template selection UI
  function updateTemplateSelection(template) {
    templateOptions.forEach(option => {
      option.classList.toggle('active', option.dataset.template === template);
    });
  }

  // Apply settings to UI
  function applySettings() {
    toggleTranscript.classList.toggle('active', settings.autoTranscript);
    toggleStyle.classList.toggle('active', settings.includeStyle);
    toggleHistory.classList.toggle('active', settings.saveHistory);
    languageSelect.value = settings.language;
  }

  // Setup event listeners
  function setupEventListeners() {
    // AI selector
    aiOptions.forEach(option => {
      option.addEventListener('click', () => {
        currentAI = option.dataset.ai;
        updateAISelection(currentAI);
        saveSettings();
      });
    });

    // Template selector
    templateOptions.forEach(option => {
      option.addEventListener('click', () => {
        currentTemplate = option.dataset.template;
        updateTemplateSelection(currentTemplate);
        saveSettings();
        
        if (currentTemplate === 'custom') {
          showCustomPromptDialog();
        }
      });
    });

    // Toggles
    toggleTranscript.addEventListener('click', () => {
      settings.autoTranscript = !settings.autoTranscript;
      toggleTranscript.classList.toggle('active');
      saveSettings();
    });

    toggleStyle.addEventListener('click', () => {
      settings.includeStyle = !settings.includeStyle;
      toggleStyle.classList.toggle('active');
      saveSettings();
    });

    toggleHistory.addEventListener('click', () => {
      settings.saveHistory = !settings.saveHistory;
      toggleHistory.classList.toggle('active');
      saveSettings();
    });

    // Language select
    languageSelect.addEventListener('change', () => {
      settings.language = languageSelect.value;
      saveSettings();
    });

    // Clear history
    clearHistoryBtn.addEventListener('click', async () => {
      await chrome.storage.local.remove(['summaryHistory']);
      await loadHistory();
    });

    // Summarize button
    summarizeBtn.addEventListener('click', handleSummarize);

    // Open settings (placeholder for advanced settings page)
    openSettingsBtn.addEventListener('click', () => {
      alert('Advanced settings coming soon! For now, use the toggles above.');
    });
  }

  // Handle summarize click
  async function handleSummarize() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab.url.includes('youtube.com/watch')) {
        alert('Please navigate to a YouTube video first!');
        return;
      }

      const videoUrl = tab.url;
      const videoId = extractVideoId(videoUrl);
      
      // Get prompt based on template
      let prompt = buildPrompt(currentTemplate, settings.language);
      
      // Fetch transcript if enabled
      if (settings.autoTranscript) {
        const transcript = await fetchTranscript(videoId);
        if (transcript) {
          prompt += `\n\nVideo Transcript:\n${transcript}`;
        }
      }
      
      // Prepare data to send
      const payload = {
        action: 'summarize',
        aiPlatform: currentAI,
        videoUrl: videoUrl,
        videoId: videoId,
        prompt: prompt,
        template: currentTemplate,
        settings: settings,
        timestamp: Date.now()
      };

      // Save to history if enabled
      if (settings.saveHistory) {
        await saveToHistory({
          videoUrl: videoUrl,
          videoId: videoId,
          aiPlatform: currentAI,
          template: currentTemplate,
          timestamp: Date.now()
        });
      }

      // Send to background script
      chrome.runtime.sendMessage(payload, (response) => {
        if (chrome.runtime.lastError) {
          console.error('[Popup] Message error:', chrome.runtime.lastError);
        }
        window.close();
      });

    } catch (e) {
      console.error('[Popup] Summarize error:', e);
      alert('Error: ' + e.message);
    }
  }

  // Build prompt from template
  function buildPrompt(template, lang) {
    const basePrompt = PROMPT_TEMPLATES[template]?.[lang] || PROMPT_TEMPLATES.summary.en;
    
    const platformInstructions = {
      gemini: 'Summarize this YouTube video:',
      claude: 'Please analyze this YouTube video:',
      chatgpt: 'Watch and summarize this YouTube video:',
      notebooklm: 'Create notes from this YouTube video:'
    };

    return `${platformInstructions[currentAI] || basePrompt}\n\n{{VIDEO_URL}}\n\n${basePrompt}`;
  }

  // Extract video ID from URL
  function extractVideoId(url) {
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:.*v=|.*\/))([\w-]+)/);
    return match ? match[1] : null;
  }

  // Fetch YouTube transcript (via content script)
  async function fetchTranscript(videoId) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'getTranscript' });
      return response?.transcript || null;
    } catch (e) {
      console.warn('[Popup] Could not fetch transcript:', e);
      return null;
    }
  }

  // Save to history
  async function saveToHistory(item) {
    try {
      const result = await chrome.storage.local.get(['summaryHistory']);
      const history = result.summaryHistory || [];
      
      // Add new item at beginning
      history.unshift(item);
      
      // Keep only last 20 items
      if (history.length > 20) {
        history.splice(20);
      }
      
      await chrome.storage.local.set({ summaryHistory: history });
    } catch (e) {
      console.error('[Popup] Error saving history:', e);
    }
  }

  // Load and display history
  async function loadHistory() {
    try {
      const result = await chrome.storage.local.get(['summaryHistory']);
      const history = result.summaryHistory || [];
      
      if (history.length === 0) {
        historyList.innerHTML = '<div class="empty-state">No recent summaries</div>';
        return;
      }
      
      historyList.innerHTML = history.map(item => `
        <div class="history-item" data-url="${item.videoUrl}">
          <div class="history-date">${formatDate(item.timestamp)} • ${item.aiPlatform}</div>
          <div class="history-video">${item.videoUrl}</div>
        </div>
      `).join('');
      
      // Add click handlers to history items
      historyList.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', () => {
          const url = item.dataset.url;
          chrome.tabs.create({ url });
        });
      });
      
    } catch (e) {
      console.error('[Popup] Error loading history:', e);
      historyList.innerHTML = '<div class="empty-state">Error loading history</div>';
    }
  }

  // Format date
  function formatDate(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
    
    return date.toLocaleDateString();
  }

  // Show custom prompt dialog
  function showCustomPromptDialog() {
    const customPrompt = prompt('Enter your custom prompt:');
    if (customPrompt) {
      // Store custom prompt temporarily
      chrome.storage.local.set({ customPromptText: customPrompt });
    } else {
      // Revert to previous template if cancelled
      currentTemplate = 'summary';
      updateTemplateSelection('summary');
    }
  }

  // Start initialization
  init();

})();
