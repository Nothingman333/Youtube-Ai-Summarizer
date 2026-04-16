// Claude AI Auto-Send Script - YouTube AI Summarize Pro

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

    if (aiPlatform !== 'claude') return;

    // Clear pending action
    chrome.storage.local.remove(['pendingAction']);

    // Wait for Claude to be ready, then send
    waitForClaudeAndSend(prompt, videoUrl);
  });

  function waitForClaudeAndSend(prompt, videoUrl, attempts = 0) {
    if (attempts > 40) {
      showToast('⚠️ Claude not ready. Please paste manually.', 'error');
      return;
    }

    const input = findClaudeInput();
    if (!input) {
      setTimeout(() => waitForClaudeAndSend(prompt, videoUrl, attempts + 1), 500);
      return;
    }

    setTimeout(() => {
      typeAndSend(input, prompt, videoUrl);
    }, 800);
  }

  function findClaudeInput() {
    // Claude uses a textarea for input
    const selectors = [
      'textarea[placeholder*="message"]',
      'textarea[placeholder*="Claude"]',
      '.chat-input textarea',
      'div[contenteditable="true"]',
      'textarea'
    ];

    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function findSendButton() {
    const selectors = [
      'button[aria-label*="send"]',
      'button[type="submit"]',
      '.send-button',
      'button:has(svg)',
      '[data-testid="send-button"]'
    ];

    for (const sel of selectors) {
      try {
        const el = document.querySelector(sel);
        if (el && !el.disabled) return el;
      } catch (e) {}
    }

    // Fallback: find button with paper plane icon
    const buttons = document.querySelectorAll('button');
    for (const btn of buttons) {
      const svg = btn.querySelector('svg');
      if (svg) {
        return btn;
      }
    }
    return null;
  }

  function typeAndSend(input, prompt, videoUrl) {
    try {
      input.focus();

      // For textarea
      if (input.tagName === 'TEXTAREA') {
        input.value = `${prompt}\n\nVideo URL: ${videoUrl}`;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      } 
      // For contenteditable div
      else {
        input.innerHTML = `${prompt.replace(/\n/g, '<br>')}<br><br>Video URL: <a href="${videoUrl}">${videoUrl}</a>`;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }

      // Wait then send
      setTimeout(() => {
        const sendBtn = findSendButton();
        if (sendBtn && !sendBtn.disabled) {
          sendBtn.click();
          showToast('✓ Sent to Claude!', 'success');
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
      console.error('[Claude] Error:', e);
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

  // Listen for processPending message from background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'processPending') {
      chrome.storage.local.get(['pendingAction'], (data) => {
        if (data.pendingAction && data.pendingAction.aiPlatform === 'claude') {
          const { prompt, videoUrl } = data.pendingAction;
          waitForClaudeAndSend(prompt, videoUrl);
        }
        sendResponse({ received: true });
      });
      return true;
    }
  });

})();
