// Background Service Worker - YouTube AI Summarize Pro

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'summarize') {
    handleSummarize(message);
    sendResponse({ success: true });
  }
  return true;
});

async function handleSummarize(message) {
  const { aiPlatform, videoUrl, prompt, settings } = message;
  
  // Determine target URL based on AI platform
  const platformUrls = {
    gemini: 'https://gemini.google.com/app',
    claude: 'https://claude.ai/',
    chatgpt: 'https://chat.openai.com/',
    notebooklm: 'https://notebooklm.google.com/'
  };
  
  const targetUrl = platformUrls[aiPlatform] || platformUrls.gemini;
  
  // Save payload to storage for the target platform's content script
  await chrome.storage.local.set({
    pendingAction: {
      action: 'summarize',
      aiPlatform: aiPlatform,
      videoUrl: videoUrl,
      prompt: prompt,
      settings: settings,
      timestamp: Date.now()
    }
  });
  
  // Open the AI platform in a new tab
  const tab = await chrome.tabs.create({ url: targetUrl });
  
  // Inject platform-specific script if needed
  setTimeout(async () => {
    try {
      const scripts = {
        gemini: 'gemini.js',
        claude: 'claude.js',
        chatgpt: 'chatgpt.js',
        notebooklm: 'notebooklm.js'
      };
      
      // The content script should already be loaded via manifest
      // This is just a fallback to ensure it runs
      await chrome.tabs.sendMessage(tab.id, { action: 'processPending' });
    } catch (e) {
      console.error('[Background] Error injecting script:', e);
    }
  }, 1000);
}

// Clean up old pending actions periodically
setInterval(async () => {
  const result = await chrome.storage.local.get(['pendingAction']);
  if (result.pendingAction) {
    const age = Date.now() - result.pendingAction.timestamp;
    if (age > 300000) { // 5 minutes
      await chrome.storage.local.remove(['pendingAction']);
    }
  }
}, 60000);

// Handle extension icon click
chrome.action.onClicked.addListener(async (tab) => {
  if (tab.url.includes('youtube.com/watch')) {
    // Open popup programmatically by showing notification
    chrome.notifications?.create('summarize-notice', {
      type: 'basic',
      iconUrl: 'icon.png',
      title: 'AI Summarize Pro',
      message: 'Click the extension icon to summarize this video'
    });
  } else {
    chrome.notifications?.create('youtube-notice', {
      type: 'basic',
      iconUrl: 'icon.png',
      title: 'AI Summarize Pro',
      message: 'Navigate to a YouTube video to use summarization'
    });
  }
});

console.log('[Background] YouTube AI Summarize Pro service worker initialized');
