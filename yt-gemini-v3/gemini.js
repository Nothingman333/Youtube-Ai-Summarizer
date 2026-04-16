// YouTube Gemini Summarize - Gemini Auto-Send Script

(function () {
  'use strict';

  // Only run if there's a pending prompt that was set recently (within 30 seconds)
  chrome.storage.local.get(['pendingGeminiPrompt', 'promptTimestamp'], (data) => {
    if (!data.pendingGeminiPrompt) return;
    
    const age = Date.now() - (data.promptTimestamp || 0);
    if (age > 30000) {
      // Prompt is stale, ignore
      chrome.storage.local.remove(['pendingGeminiPrompt', 'promptTimestamp']);
      return;
    }

    const prompt = data.pendingGeminiPrompt;
    // Clear it so it doesn't fire again on refresh
    chrome.storage.local.remove(['pendingGeminiPrompt', 'promptTimestamp']);

    // Wait for Gemini's input to be ready, then type and send
    waitForInputAndSend(prompt);
  });

  function waitForInputAndSend(prompt, attempts = 0) {
    if (attempts > 40) return; // Give up after ~20 seconds

    const input = findGeminiInput();
    if (!input) {
      setTimeout(() => waitForInputAndSend(prompt, attempts + 1), 500);
      return;
    }

    // Small extra delay to make sure Gemini is fully ready
    setTimeout(() => {
      typeAndSend(input, prompt);
    }, 800);
  }

  function findGeminiInput() {
    // Gemini uses a rich contenteditable div
    const selectors = [
      'div.ql-editor[contenteditable="true"]',
      'rich-textarea div[contenteditable="true"]',
      'div[contenteditable="true"].input-area',
      'p[data-placeholder]',
      '.input-area-container div[contenteditable="true"]',
      'div[contenteditable="true"]'
    ];

    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function findSendButton() {
    const selectors = [
      'button[aria-label="Send message"]',
      'button[aria-label="Gönder"]',
      'button[data-test-id="send-button"]',
      'button.send-button',
      'button[jsname="Qx7uuf"]',
      'button[aria-label*="end"]',
      '.send-button-container button',
      'toolbar-actions button:last-child'
    ];

    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }

    // Fallback: find button with send icon (svg arrow)
    const buttons = document.querySelectorAll('button');
    for (const btn of buttons) {
      const label = btn.getAttribute('aria-label') || '';
      if (label.toLowerCase().includes('send') || label.includes('Gönder')) {
        return btn;
      }
    }
    return null;
  }

  function typeAndSend(input, prompt) {
    try {
      // Focus the input
      input.focus();
      
      // For contenteditable divs, we need to set innerHTML and dispatch events
      // Clear existing content
      input.innerHTML = '';
      
      // Use execCommand to insert text (works better with contenteditable)
      document.execCommand('selectAll', false, null);
      document.execCommand('delete', false, null);
      document.execCommand('insertText', false, prompt);

      // If execCommand didn't work, try direct manipulation
      if (!input.textContent.trim()) {
        input.textContent = prompt;
        // Place cursor at end
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(input);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }

      // Dispatch input events to trigger Gemini's reactivity
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.dispatchEvent(new InputEvent('input', { bubbles: true, data: prompt }));

      // Wait a bit then find and click send button
      setTimeout(() => {
        attemptSend(input, prompt, 0);
      }, 600);

    } catch (e) {
      console.error('[Gemini Summarize] Error typing:', e);
    }
  }

  function attemptSend(input, prompt, attempts) {
    if (attempts > 10) return;

    // Make sure text is still there
    const currentText = input.textContent || input.innerText || '';
    if (!currentText.trim()) {
      // Re-type
      document.execCommand('insertText', false, prompt);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      setTimeout(() => attemptSend(input, prompt, attempts + 1), 400);
      return;
    }

    const sendBtn = findSendButton();
    if (sendBtn && !sendBtn.disabled) {
      sendBtn.click();
    } else {
      // Try pressing Enter as fallback
      input.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        bubbles: true,
        cancelable: true
      }));
      // Retry finding send button
      if (!sendBtn) {
        setTimeout(() => attemptSend(input, prompt, attempts + 1), 500);
      }
    }
  }

})();
