// ChatGPT Auto-Send Script - YouTube AI Summarize Pro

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

    if (aiPlatform !== 'chatgpt') return;

    // Clear pending action
    chrome.storage.local.remove(['pendingAction']);

    // Wait for ChatGPT to be ready, then send
    waitForChatGPTAndSend(prompt, videoUrl);
  });

  function waitForChatGPTAndSend(prompt, videoUrl, attempts = 0) {
    if (attempts > 40) {
      showToast('⚠️ ChatGPT not ready. Please paste manually.', 'error');
      return;
    }

    const input = findChatGPTInput();
    if (!input) {
      setTimeout(() => waitForChatGPTAndSend(prompt, videoUrl, attempts + 1), 500);
      return;
    }

    setTimeout(() => {
      typeAndSend(input, prompt, videoUrl);
    }, 800);
  }

  function findChatGPTInput() {
    // ChatGPT uses a textarea
    const selectors = [
      'textarea[placeholder*="message"]',
      'textarea[placeholder*="ChatGPT"]',
      'textarea[data-id="root"]',
      '.chat-input textarea',
      'form textarea'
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
    // Look for the send button (paper plane icon)
    const buttons = document.querySelectorAll('button[type="submit"], button[aria-label*="send"]');
    
    for (const btn of buttons) {
      if (!btn.disabled) return btn;
    }

    // Fallback: find by SVG icon
    const allButtons = document.querySelectorAll('button');
    for (const btn of allButtons) {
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

      // Set value for textarea
      const fullMessage = `${prompt}\n\nVideo URL: ${videoUrl}`;
      input.value = fullMessage;
      
      // Dispatch events to trigger React's state update
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      
      // Additional event for React 18+
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
      if (nativeInputValueSetter) {
        nativeInputValueSetter.call(input, fullMessage);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }

      // Wait then send
      setTimeout(() => {
        const sendBtn = findSendButton();
        if (sendBtn && !sendBtn.disabled) {
          sendBtn.click();
          showToast('✓ Sent to ChatGPT!', 'success');
        } else {
          // Try Enter key as fallback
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
      console.error('[ChatGPT] Error:', e);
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
  document.body.classList.add('chatgpt-theme');

  // Listen for processPending message from background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'processPending') {
      chrome.storage.local.get(['pendingAction'], (data) => {
        if (data.pendingAction && data.pendingAction.aiPlatform === 'chatgpt') {
          const { prompt, videoUrl } = data.pendingAction;
          waitForChatGPTAndSend(prompt, videoUrl);
        }
        sendResponse({ received: true });
      });
      return true;
    }
  });

})();
