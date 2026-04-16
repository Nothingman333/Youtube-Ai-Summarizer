// YouTube Gemini Summarize - Content Script

(function () {
  'use strict';

  let buttonInjected = false;
  let currentUrl = location.href;

  function getVideoUrl() {
    return window.location.href;
  }

  function openGeminiWithSummary() {
    const videoUrl = getVideoUrl();
    const prompt = `Summarize this YouTube video: ${videoUrl}`;
    // Save prompt to storage so gemini.js can pick it up and auto-send
    chrome.storage.local.set({ 
      pendingGeminiPrompt: prompt, 
      promptTimestamp: Date.now() 
    }, () => {
      window.open('https://gemini.google.com/app', '_blank');
    });
  }

  function createSummarizeButton() {
    const btn = document.createElement('button');
    btn.id = 'gemini-summarize-btn';
    btn.innerHTML = `
      <span class="gem-icon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2L13.5 8.5L20 7L15.5 12L20 17L13.5 15.5L12 22L10.5 15.5L4 17L8.5 12L4 7L10.5 8.5L12 2Z" fill="currentColor"/>
        </svg>
      </span>
      <span class="gem-text">Summarize</span>
    `;
    btn.addEventListener('click', openGeminiWithSummary);
    return btn;
  }

  function injectButton() {
    if (document.getElementById('gemini-summarize-btn')) return;

    const likeButton = document.querySelector(
      '#segmented-like-button, ytd-segmented-like-dislike-button-renderer, #top-level-buttons-computed'
    );
    if (!likeButton) return;

    const btn = createSummarizeButton();
    likeButton.insertAdjacentElement('afterend', btn);

    // Ko-fi small inline button — inserted right after Summarize
    if (!document.getElementById('gemini-kofi-inline')) {
      const kofi = document.createElement('a');
      kofi.id = 'gemini-kofi-inline';
      kofi.href = 'https://ko-fi.com/W7W2DP17Q';
      kofi.target = '_blank';
      kofi.rel = 'noopener noreferrer';
      kofi.title = 'Support on Ko-fi ☕';
      kofi.innerHTML = '☕';
      btn.insertAdjacentElement('afterend', kofi);
    }

    buttonInjected = true;
  }

  function tryInject() {
    if (location.pathname === '/watch') {
      injectButton();
    }
  }

  const observer = new MutationObserver(() => {
    if (location.href !== currentUrl) {
      currentUrl = location.href;
      buttonInjected = false;
    }
    if (!buttonInjected || !document.getElementById('gemini-summarize-btn')) {
      tryInject();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

  tryInject();

  window.addEventListener('yt-navigate-finish', () => {
    buttonInjected = false;
    setTimeout(tryInject, 500);
    setTimeout(tryInject, 1500);
    setTimeout(tryInject, 3000);
  });
})();
