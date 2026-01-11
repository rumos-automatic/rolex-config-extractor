// Rolex Config Extractor - Side Panel Script

// DOM Elements
const statusEl = document.getElementById('status');
const progressSection = document.getElementById('progress-section');
const progressText = document.getElementById('progress-text');
const progressFill = document.getElementById('progress-fill');
const currentModel = document.getElementById('current-model');
const currentStep = document.getElementById('current-step');
const modelsCount = document.getElementById('models-count');
const entriesCount = document.getElementById('entries-count');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const downloadBtn = document.getElementById('download-btn');
const logContainer = document.getElementById('log-container');
const logCount = document.getElementById('log-count');
const errorBox = document.getElementById('error-box');
const errorText = document.getElementById('error-text');

let isRunning = false;
let logEntries = 0;
let extractedData = [];

// Update status display
function setStatus(status, className) {
  statusEl.textContent = status;
  statusEl.className = 'status-value ' + className;
}

// Add log entry
function addLog(message, type = '') {
  const entry = document.createElement('div');
  entry.className = 'log-entry ' + type;
  const time = new Date().toLocaleTimeString('ja-JP');
  entry.textContent = `[${time}] ${message}`;
  logContainer.appendChild(entry);
  logContainer.scrollTop = logContainer.scrollHeight;
  logEntries++;
  logCount.textContent = `${logEntries}件`;
}

// Show error
function showError(message) {
  errorBox.classList.add('show');
  errorText.textContent = message;
}

// Hide error
function hideError() {
  errorBox.classList.remove('show');
}

// Update progress
function updateProgress(current, total, modelName, step) {
  progressSection.style.display = 'block';
  progressText.textContent = `${current} / ${total}`;
  const percent = total > 0 ? (current / total) * 100 : 0;
  progressFill.style.width = `${percent}%`;
  currentModel.textContent = modelName || '-';
  currentStep.textContent = step || '-';
  modelsCount.textContent = total;
}

// Update entries count
function updateEntries(count) {
  entriesCount.textContent = count;
}

// Check if on Rolex configure page
async function checkPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab.url || !tab.url.includes('rolex.com') || !tab.url.includes('/watches/configure')) {
    showError('Rolexの設定ページ(/watches/configure)を開いてください');
    startBtn.disabled = true;
    return false;
  }
  hideError();
  startBtn.disabled = false;
  return true;
}

// Ensure content script is loaded
async function ensureContentScriptLoaded(tabId) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, { action: 'ping' }, (response) => {
      if (chrome.runtime.lastError || !response) {
        addLog('コンテンツスクリプトを注入中...', 'info');
        chrome.scripting.executeScript({
          target: { tabId: tabId },
          files: ['scripts/content.js']
        }).then(() => {
          setTimeout(() => resolve(true), 500);
        }).catch((err) => {
          addLog(`スクリプト注入失敗: ${err.message}`, 'error');
          resolve(false);
        });
      } else {
        addLog('コンテンツスクリプト確認OK', 'success');
        resolve(true);
      }
    });
  });
}

// Start extraction
async function startExtraction() {
  if (!(await checkPage())) return;

  hideError();
  isRunning = true;
  extractedData = [];

  startBtn.style.display = 'none';
  stopBtn.style.display = 'block';
  downloadBtn.style.display = 'none';

  setStatus('実行中...', 'running');
  addLog('抽出開始', 'info');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const loaded = await ensureContentScriptLoaded(tab.id);
    if (!loaded) {
      showError('スクリプトの読み込みに失敗しました');
      resetUI();
      return;
    }

    // Send start message
    chrome.tabs.sendMessage(tab.id, { action: 'startExtraction' }, (response) => {
      if (chrome.runtime.lastError) {
        addLog(`エラー: ${chrome.runtime.lastError.message}`, 'error');
        showError(chrome.runtime.lastError.message);
        resetUI();
        return;
      }

      if (response && response.success) {
        addLog(`抽出完了: ${response.count}件`, 'success');
        setStatus('完了', 'complete');
        extractedData = response.data || [];
        updateEntries(response.count);
        if (response.count > 0) {
          downloadBtn.style.display = 'block';
        }
      } else {
        addLog(`抽出失敗: ${response?.error || '不明なエラー'}`, 'error');
        showError(response?.error || '抽出に失敗しました');
      }
      resetUI();
    });

  } catch (error) {
    addLog(`エラー: ${error.message}`, 'error');
    showError(error.message);
    resetUI();
  }
}

// Stop extraction
async function stopExtraction() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { action: 'stopExtraction' });
  addLog('停止リクエスト送信', 'warning');
  isRunning = false;
  resetUI();
}

// Reset UI after extraction
function resetUI() {
  isRunning = false;
  startBtn.style.display = 'block';
  stopBtn.style.display = 'none';
}

// Download CSV
function downloadCSV() {
  addLog('CSVダウンロード中...', 'info');
  // The CSV is auto-downloaded by content script
  // This is a fallback if needed
}

// Listen for progress updates from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'PROGRESS_UPDATE') {
    updateProgress(
      message.current,
      message.total,
      message.modelName,
      message.step
    );
    if (message.entries !== undefined) {
      updateEntries(message.entries);
    }
  }

  if (message.type === 'LOG') {
    addLog(message.text, message.level || '');
  }

  if (message.type === 'EXTRACTION_COMPLETE') {
    setStatus('完了', 'complete');
    updateEntries(message.count);
    addLog(`抽出完了: ${message.count}件`, 'success');
    downloadBtn.style.display = 'block';
    resetUI();
  }

  if (message.type === 'EXTRACTION_ERROR') {
    setStatus('エラー', 'error');
    addLog(`エラー: ${message.error}`, 'error');
    showError(message.error);
    resetUI();
  }
});

// Event listeners
startBtn.addEventListener('click', startExtraction);
stopBtn.addEventListener('click', stopExtraction);
downloadBtn.addEventListener('click', downloadCSV);

// Initialize
checkPage();
addLog('サイドパネル初期化完了', 'info');

// Re-check page when tab changes
chrome.tabs.onActivated.addListener(() => {
  checkPage();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url) {
    checkPage();
  }
});
