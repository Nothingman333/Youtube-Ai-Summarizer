// Gemini Style Reference - Content Script
// Adds a "Style" button to Gemini's toolbar
// Selected images are passed to Gemini as style references

(function () {
  'use strict';

  const STYLE_MESSAGE = `The images I attached to this message are for STYLE and AESTHETIC reference only.
They have nothing to do with the content, subject or objects.
Please use the following from these images as reference:
• Drawing/painting technique
• Color palette and toning
• Brush strokes or line quality
• Overall aesthetic atmosphere
...Use ONLY the STYLE of the images, not their content.`;

  let stilButtonInjected = false;
  let filePickerInput = null;
  let modalOverlay = null;
  let selectedFiles = [];

  // ─── File Picker Input (hidden) ───────────────────────────────────────────
  function createHiddenFilePicker() {
    if (filePickerInput) return;
    filePickerInput = document.createElement('input');
    filePickerInput.type = 'file';
    filePickerInput.accept = 'image/*';
    filePickerInput.multiple = true;
    filePickerInput.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
    filePickerInput.addEventListener('change', onFilesSelected);
    document.body.appendChild(filePickerInput);
  }

  // ─── Find Gemini's own file input ─────────────────────────────────────────
  function findGeminiFileInput() {
    const candidates = [
      'input[type="file"][accept*="image"]',
      'input[type="file"]',
    ];
    for (const sel of candidates) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  // ─── Find Gemini's text input ──────────────────────────────────────────────
  function findGeminiTextInput() {
    const selectors = [
      'div.ql-editor[contenteditable="true"]',
      'rich-textarea div[contenteditable="true"]',
      'div[contenteditable="true"]',
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  // ─── Inject files into Gemini ─────────────────────────────────────────────
  async function injectFilesIntoGemini(files) {
    // Try to find and trigger Gemini's native file input
    const geminiInput = findGeminiFileInput();

    if (geminiInput) {
      try {
        const dt = new DataTransfer();
        for (const file of files) {
          dt.items.add(file);
        }
        Object.defineProperty(geminiInput, 'files', {
          value: dt.files,
          writable: false,
          configurable: true,
        });
        geminiInput.dispatchEvent(new Event('change', { bubbles: true }));
        geminiInput.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      } catch (e) {
        console.warn('[Stil] Native inject failed, trying clipboard paste:', e);
      }
    }

    // Fallback: paste via clipboard API (if available)
    try {
      const items = [];
      for (const file of files) {
        items.push(new ClipboardItem({ [file.type]: file }));
      }
      // We can't actually write to clipboard without user gesture for each,
      // so we'll use drag & drop simulation instead
      await simulateDrop(files);
      return true;
    } catch (e) {
      console.warn('[Stil] Clipboard fallback failed:', e);
    }

    return false;
  }

  // ─── Simulate drag & drop onto Gemini input area ──────────────────────────
  async function simulateDrop(files) {
    const dropTarget =
      document.querySelector('rich-textarea') ||
      document.querySelector('.input-area') ||
      document.querySelector('div[contenteditable="true"]') ||
      document.body;

    const dt = new DataTransfer();
    for (const file of files) {
      dt.items.add(file);
    }

    const eventsToDispatch = ['dragenter', 'dragover', 'drop'];
    for (const evtName of eventsToDispatch) {
      const evt = new DragEvent(evtName, {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt,
      });
      dropTarget.dispatchEvent(evt);
    }
  }

  // ─── Add style text to Gemini input ───────────────────────────────────────
  function injectStyleText() {
    const input = findGeminiTextInput();
    if (!input) return;

    input.focus();
    const existing = input.textContent || '';
    if (!existing.includes('STYLE')) {
      // Prepend or set style message
      document.execCommand('selectAll', false, null);
      document.execCommand('delete', false, null);
      document.execCommand('insertText', false, STYLE_MESSAGE);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  // ─── On Files Selected ────────────────────────────────────────────────────
  async function onFilesSelected(e) {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    selectedFiles = files;

    // Show preview modal
    showPreviewModal(files);
  }

  // ─── Preview Modal ─────────────────────────────────────────────────────────
  function showPreviewModal(files) {
    if (modalOverlay) modalOverlay.remove();

    modalOverlay = document.createElement('div');
    modalOverlay.id = 'stil-modal-overlay';

    const modal = document.createElement('div');
    modal.id = 'stil-modal';

    modal.innerHTML = `
      <div class="stil-modal-header">
        <div class="stil-modal-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L13.5 8.5L20 7L15.5 12L20 17L13.5 15.5L12 22L10.5 15.5L4 17L8.5 12L4 7L10.5 8.5L12 2Z" fill="url(#grad1)"/>
            <defs>
              <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#c084fc"/>
                <stop offset="100%" style="stop-color:#38bdf8"/>
              </linearGradient>
            </defs>
          </svg>
          <span>Style Reference</span>
        </div>
        <button class="stil-modal-close" id="stil-modal-close">✕</button>
      </div>

      <div class="stil-modal-body">
        <div class="stil-info-box">
          <span class="stil-info-icon">ℹ️</span>
          <p>These images will be sent to Gemini as <strong>style reference only</strong>.<br>
          Gemini will reference the drawing style and aesthetics, not the content.</p>
        </div>

        <div class="stil-preview-grid" id="stil-preview-grid"></div>

        <div class="stil-message-preview">
          <div class="stil-message-label">Message that will be sent to Gemini:</div>
          <div class="stil-message-text">${STYLE_MESSAGE.replace(/\n/g, '<br>')}</div>
        </div>
      </div>

      <div class="stil-modal-footer">
        <button class="stil-btn-secondary" id="stil-add-more">+ Add More</button>
        <div class="stil-footer-right">
          <button class="stil-btn-cancel" id="stil-cancel">Cancel</button>
          <button class="stil-btn-send" id="stil-send">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M22 2L11 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Send to Gemini
          </button>
        </div>
      </div>
    `;

    modalOverlay.appendChild(modal);
    document.body.appendChild(modalOverlay);

    // Populate preview grid
    const grid = document.getElementById('stil-preview-grid');
    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const card = document.createElement('div');
        card.className = 'stil-preview-card';
        card.innerHTML = `
          <img src="${e.target.result}" alt="Style ${idx + 1}">
          <button class="stil-remove-img" data-idx="${idx}">✕</button>
          <div class="stil-img-label">Image ${idx + 1}</div>
        `;
        card.querySelector('.stil-remove-img').addEventListener('click', () => {
          selectedFiles.splice(idx, 1);
          if (selectedFiles.length === 0) {
            modalOverlay.remove();
          } else {
            showPreviewModal(selectedFiles);
          }
        });
        grid.appendChild(card);
      };
      reader.readAsDataURL(file);
    });

    // Events
    document.getElementById('stil-modal-close').addEventListener('click', () => modalOverlay.remove());
    document.getElementById('stil-cancel').addEventListener('click', () => modalOverlay.remove());
    document.getElementById('stil-add-more').addEventListener('click', () => {
      filePickerInput.value = '';
      filePickerInput.click();
    });
    document.getElementById('stil-send').addEventListener('click', sendToGemini);
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) modalOverlay.remove();
    });
  }

  // ─── Send Everything to Gemini ─────────────────────────────────────────────
  async function sendToGemini() {
    const sendBtn = document.getElementById('stil-send');
    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.innerHTML = '<span class="stil-spinner"></span> Sending...';
    }

    // 1. Inject files
    const injected = await injectFilesIntoGemini(selectedFiles);

    // 2. Inject text
    setTimeout(() => {
      injectStyleText();

      // 3. Close modal
      setTimeout(() => {
        if (modalOverlay) modalOverlay.remove();
        selectedFiles = [];

        // 4. Show toast
        showToast(injected
          ? `✓ ${selectedFiles.length || 'Images'} sent! Style message added.`
          : '⚠️ Images can be added manually — style message is ready!'
        );
      }, 500);
    }, 300);
  }

  // ─── Toast Notification ────────────────────────────────────────────────────
  function showToast(msg) {
    const existing = document.getElementById('stil-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'stil-toast';
    toast.textContent = msg;
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.add('stil-toast-show'), 10);
    setTimeout(() => {
      toast.classList.remove('stil-toast-show');
      setTimeout(() => toast.remove(), 400);
    }, 3500);
  }

  // ─── Inject Stil Button into Gemini Toolbar ───────────────────────────────
  function findToolbar() {
    // Gemini's toolbar area near the input
    const candidates = [
      'div[jsname="UQuaGc"]',           // tools row
      '.trailing-actions',
      '.input-pills',
      'toolset-input-pills',
      'div.tools-row',
      '[data-test-id="input-footer"]',
      'div.input-area-footer',
      'footer-action-buttons',
      '.input-area div[role="toolbar"]',
      // Look for the area containing the image/attachment button
      'uploader-drop-target',
    ];
    for (const sel of candidates) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    // Broad fallback: find the row containing the image upload button
    const imgBtn = document.querySelector(
      'button[aria-label*="image"], button[aria-label*="resim"], button[aria-label*="Image"], button[aria-label*="Add"], button[jsname="r8qRAd"]'
    );
    if (imgBtn) return imgBtn.closest('div') || imgBtn.parentElement;

    return null;
  }

  function injectStilButton() {
    if (document.getElementById('gemini-stil-btn')) return;

    const toolbar = findToolbar();
    if (!toolbar) return;

    createHiddenFilePicker();

    const btn = document.createElement('button');
    btn.id = 'gemini-stil-btn';
    btn.title = 'Add style reference images';
    btn.innerHTML = `
      <span class="stil-btn-icon">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="3" fill="currentColor"/>
          <path d="M3 9a2 2 0 0 1 2-2h1l2-3h4l2 3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z" stroke="currentColor" stroke-width="1.8" fill="none"/>
        </svg>
      </span>
      <span class="stil-btn-label">Style</span>
    `;

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      selectedFiles = [];
      filePickerInput.value = '';
      filePickerInput.click();
    });

    // Try to insert near image button
    const imageBtn = toolbar.querySelector(
      'button[aria-label*="image"], button[aria-label*="Image"], button[aria-label*="Add"], button[aria-label*="resim"]'
    );
    if (imageBtn) {
      imageBtn.insertAdjacentElement('afterend', btn);
    } else {
      toolbar.appendChild(btn);
    }

    stilButtonInjected = true;
  }

  // ─── Observe DOM for toolbar ───────────────────────────────────────────────
  const observer = new MutationObserver(() => {
    if (!stilButtonInjected || !document.getElementById('gemini-stil-btn')) {
      stilButtonInjected = false;
      injectStilButton();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // Initial attempt
  setTimeout(injectStilButton, 800);
  setTimeout(injectStilButton, 2000);
  setTimeout(injectStilButton, 4000);

})();
