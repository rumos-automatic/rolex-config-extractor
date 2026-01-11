// Rolex Config Extractor - Popup Script
// Sends messages to content script and displays status

// DOM Elements
const statusText = document.getElementById('status-text');
const progressContainer = document.getElementById('progress-container');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const resultContainer = document.getElementById('result-container');
const resultText = document.getElementById('result-text');
const downloadBtn = document.getElementById('download-btn');
const errorContainer = document.getElementById('error-container');
const errorText = document.getElementById('error-text');

// Check if we're on the Rolex configure page
async function checkCurrentPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab.url || !tab.url.includes('rolex.com') || !tab.url.includes('/watches/configure')) {
    showError('Rolexの設定ページ(/watches/configure)を開いてください');
    startBtn.disabled = true;
    return false;
  }
  return true;
}

// Show error message
function showError(message) {
  errorContainer.style.display = 'block';
  errorText.textContent = message;
}

// Hide error message
function hideError() {
  errorContainer.style.display = 'none';
}

// Show result
function showResult(count) {
  resultContainer.style.display = 'block';
  resultText.textContent = `${count}件の設定を抽出しました（CSVは自動ダウンロード）`;
}

// Inject content script if not already loaded
async function ensureContentScriptLoaded(tabId) {
  try {
    // Try to ping the content script
    return new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, { action: 'ping' }, (response) => {
        if (chrome.runtime.lastError || !response) {
          // Content script not loaded, inject it
          console.log('Content script not found, injecting...');
          chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['scripts/content.js']
          }).then(() => {
            console.log('Content script injected');
            // Wait a bit for script to initialize
            setTimeout(() => resolve(true), 500);
          }).catch((err) => {
            console.error('Failed to inject content script:', err);
            resolve(false);
          });
        } else {
          console.log('Content script already loaded');
          resolve(true);
        }
      });
    });
  } catch (error) {
    console.error('Error checking content script:', error);
    return false;
  }
}

// Send message with retry
async function sendMessageWithRetry(tabId, message, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await new Promise((resolve, reject) => {
        chrome.tabs.sendMessage(tabId, message, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(response);
          }
        });
      });
      return response;
    } catch (error) {
      console.log(`Retry ${i + 1}/${maxRetries}: ${error.message}`);
      if (i < maxRetries - 1) {
        // Wait before retry
        await new Promise(r => setTimeout(r, 1000));
        // Try to inject content script again
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        await ensureContentScriptLoaded(tab.id);
      } else {
        throw error;
      }
    }
  }
}

// Start extraction by sending message to content script
async function startExtraction() {
  if (!(await checkCurrentPage())) return;

  hideError();
  startBtn.disabled = true;
  statusText.textContent = 'コンテンツスクリプトを確認中...';

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // Ensure content script is loaded
    statusText.textContent = 'スクリプト読み込み中...';
    const loaded = await ensureContentScriptLoaded(tab.id);

    if (!loaded) {
      showError('スクリプトの読み込みに失敗しました。ページを再読み込みして、拡張機能も再読み込みしてください。');
      startBtn.disabled = false;
      statusText.textContent = 'エラー';
      return;
    }

    statusText.textContent = '抽出開始中...';
    progressContainer.style.display = 'block';

    // Send message with retry
    const response = await sendMessageWithRetry(tab.id, { action: 'startExtraction' });

    if (response && response.success) {
      showResult(response.count);
      statusText.textContent = '完了';
    } else {
      showError(response?.error || '抽出に失敗しました');
      statusText.textContent = 'エラー';
    }
    startBtn.disabled = false;

  } catch (error) {
    console.error('Extraction error:', error);
    showError(`エラー: ${error.message}\n\n拡張機能を chrome://extensions/ で再読み込みしてから、ページも再読み込みしてください。`);
    startBtn.disabled = false;
    statusText.textContent = 'エラー';
  }
}

// Check extraction status (simplified - no storage)
async function checkStatus() {
  // Storage removed - status shown after extraction completes
}

// Manual CSV download - not used anymore (auto-download in content script)
async function downloadStoredCSV() {
  showError('CSVは抽出完了時に自動ダウンロードされます');
}

// Event listeners
startBtn.addEventListener('click', startExtraction);
downloadBtn.addEventListener('click', downloadStoredCSV);

// Initialize
checkCurrentPage();
checkStatus();
