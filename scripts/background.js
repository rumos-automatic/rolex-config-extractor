// Background service worker for Rolex Config Extractor

// Open side panel when extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});

// Enable side panel for Rolex pages
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tab.url && tab.url.includes('rolex.com')) {
    chrome.sidePanel.setOptions({
      tabId,
      path: 'sidepanel/sidepanel.html',
      enabled: true
    });
  }
});

// Relay messages from content script to side panel
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Forward progress updates to side panel
  if (message.type === 'PROGRESS_UPDATE' ||
      message.type === 'LOG' ||
      message.type === 'EXTRACTION_COMPLETE' ||
      message.type === 'EXTRACTION_ERROR') {
    // Broadcast to all extension pages (side panel will receive it)
    chrome.runtime.sendMessage(message).catch(() => {
      // Ignore errors if no receivers
    });
  }

  // Handle CSV download request
  if (message.type === 'DOWNLOAD_CSV') {
    downloadCSV(message.data, message.filename);
    sendResponse({ success: true });
  }

  return true;
});

// Download CSV file
function downloadCSV(csvContent, filename) {
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  chrome.downloads.download({
    url: url,
    filename: filename || 'rolex_configurations.csv',
    saveAs: true
  }, (downloadId) => {
    if (chrome.runtime.lastError) {
      console.error('Download error:', chrome.runtime.lastError);
    } else {
      console.log('Download started:', downloadId);
    }
  });
}

// Log installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('Rolex Config Extractor v2.0 installed (Side Panel Edition)');
});
