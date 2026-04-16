// NotebookLM Auto-Send Script - YouTube AI Summarize Pro

(function () {
  'use strict';

  // Check for pending action
  chrome.storage.local.get(['pendingAction'], (data) => {
    if (!data.pendingAction) return;

    const { action, videoUrl, prompt, aiPlatform, timestamp } = data.pendingAction;
    
    // Validate timestamp (within 5 minutes)
    const age = Date.now() - timestamp;
    if (age > 300000) {
      chrome.storage.local.remove(['pendingAction']);
      return;
    }

    if (aiPlatform !== 'notebooklm') return;

    // Clear pending action
    chrome.storage.local.remove(['pendingAction']);

    // Wait for NotebookLM to be ready, then send
    waitForNotebookLMAndSend(prompt, videoUrl);
  });

  function waitForNotebookLMAndSend(prompt, videoUrl, attempts = 0) {
    if (attempts > 40) {
      showToast('⚠️ NotebookLM not ready. Please paste manually.', 'error');
      return;
    }

    const input = findNotebookLMInput();
    if (!input) {
      setTimeout(() => waitForNotebookLMAndSend(prompt, videoUrl, attempts + 1), 500);
      return;
    }

    setTimeout(() => {
      typeAndSend(input, prompt, videoUrl);
    }, 800);
  }

  function findNotebookLMInput() {
    // NotebookLM uses a contenteditable div or textarea
    const selectors = [
      'div[contenteditable="true"][placeholder*="ask"]',
      'div[contenteditable="true"][placeholder*="chat"]',
      '.chat-input [contenteditable="true"]',
      'textarea[placeholder*="ask"]',
      'textarea[placeholder*="chat"]'
    ];

    for (const sel of selectors) {
      try {
        const el = document.querySelector(sel);
        if (el) return el;
      } catch (e) {}
    }
    return null;
  }

  function findSendButton() {
    const selectors = [
      'button[aria-label*="send"]',
      'button[type="submit"]',
      '.send-button',
      '[data-testid="send-button"]'
    ];

    for (const sel of selectors) {
      try {
        const el = document.querySelector(sel);
        if (el && !el.disabled) return el;
      } catch (e) {}
    }

    // Fallback: find button with send icon
    const buttons = document.querySelectorAll('button');
    for (const btn of buttons) {
      const svg = btn.querySelector('svg');
      if (svg && !btn.disabled) {
        return btn;
      }
    }
    return null;
  }

  function typeAndSend(input, prompt, videoUrl) {
    try {
      input.focus();

      const fullMessage = `${prompt}\n\nVideo URL: ${videoUrl}`;

      // For contenteditable div
      if (input.isContentEditable) {
        input.innerHTML = fullMessage.replace(/\n/g, '<br>');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      } 
      // For textarea
      else {
        input.value = fullMessage;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }

      // Wait then send
      setTimeout(() => {
        const sendBtn = findSendButton();
        if (sendBtn && !sendBtn.disabled) {
          sendBtn.click();
          showToast('✓ Sent to NotebookLM!', 'success');
        } else {
          // Try Enter key
          input.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            bubbles: true,
            cancelable: true
          }));
          showToast('✓ Message ready! Press Send.', 'success');
        }
      }, 600);

    } catch (e) {
      console.error('[NotebookLM] Error:', e);
      showToast('⚠️ Manual input required', 'error');
    }
  }

  function showToast(message, type = 'success') {
    const existing = document.querySelector('.ai-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `ai-toast ai-toast-${type === 'success' ? 'ai-toast-success' : 'ai-toast-error'} ai-toast-show`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.classList.remove('ai-toast-show');
      setTimeout(() => toast.remove(), 400);
    }, 3500);
  }

  // Add theme class for styling
  document.body.classList.add('notebooklm-theme');

  // Listen for processPending message from background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'processPending') {
      chrome.storage.local.get(['pendingAction'], (data) => {
        if (data.pendingAction && data.pendingAction.aiPlatform === 'notebooklm') {
          const { prompt, videoUrl } = data.pendingAction;
          waitForNotebookLMAndSend(prompt, videoUrl);
        }
        sendResponse({ received: true });
      });
      return true;
    }
  });

})();
