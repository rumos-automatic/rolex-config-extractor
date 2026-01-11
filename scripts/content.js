// Rolex Config Extractor - Content Script v2
// With progress reporting and improved extraction

(function() {
  'use strict';

  // Stop flag
  let shouldStop = false;

  // Known model names to filter out from dial list
  const MODEL_NAMES = [
    'ランドドゥエラー', 'デイデイト', 'スカイドゥエラー', 'レディ デイトジャスト',
    'デイトジャスト', 'オイスター パーペチュアル', 'コスモグラフ デイトナ',
    'サブマリーナー', 'シードゥエラー', 'ディープシー', 'GMTマスター Ⅱ',
    'ヨットマスター', 'エクスプローラー', 'エアキング', '1908'
  ];

  // Utility functions
  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  // Send log to side panel
  function sendLog(text, level = '') {
    chrome.runtime.sendMessage({ type: 'LOG', text, level }).catch(() => {});
    console.log(`[${level}] ${text}`);
  }

  // Send progress update to side panel
  function sendProgress(current, total, modelName, step, entries) {
    chrome.runtime.sendMessage({
      type: 'PROGRESS_UPDATE',
      current,
      total,
      modelName,
      step,
      entries
    }).catch(() => {});
  }

  // Wait for URL hash to contain specific step
  async function waitForStep(stepName, timeout = 15000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (window.location.hash.includes(`/${stepName}`)) {
        await delay(1500); // Additional stability wait
        return true;
      }
      await delay(200);
    }
    return false;
  }

  // Wait for dialog to close
  async function waitForDialogClose(timeout = 5000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const closeBtn = document.querySelector('button[aria-label*="ポップインを閉じる"]');
      if (!closeBtn) return true;
      await delay(100);
    }
    return false;
  }

  // Wait for elements with specific selector
  async function waitForElements(selector, minCount = 1, timeout = 10000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const elements = document.querySelectorAll(selector);
      if (elements.length >= minCount) {
        return [...elements];
      }
      await delay(200);
    }
    return [];
  }

  // Get dial options from figures (filter out model names)
  async function getDialOptions(timeout = 10000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const figures = document.querySelectorAll('figure');
      const dialFigures = [...figures].filter(f => {
        const text = f.textContent?.trim();
        // Filter: has text, not too long, not a model name
        return text &&
               text.length > 0 &&
               text.length < 80 &&
               !MODEL_NAMES.some(m => text.includes(m));
      });

      if (dialFigures.length > 0) {
        return dialFigures.map(f => f.textContent?.trim()).filter(Boolean);
      }
      await delay(300);
    }
    return [];
  }

  // Get all selectable options in current step
  async function getStepOptions() {
    await delay(500);
    const figures = document.querySelectorAll('figure');
    const options = [];

    for (const fig of figures) {
      const text = fig.textContent?.trim();
      if (text && text.length < 100 && !MODEL_NAMES.some(m => text.includes(m))) {
        // Check if it's clickable (has a button or is inside a button)
        const btn = fig.querySelector('button') || fig.closest('button');
        if (btn || fig.getAttribute('role') === 'button') {
          options.push({ element: fig, text });
        }
      }
    }

    return options;
  }

  // Helper to get dial type from name
  function getDialType(dialName) {
    if (!dialName) return '';
    if (dialName.includes('ダイヤ') || dialName.includes('宝石')) return '宝石入り';
    const lightColors = ['ホワイト', 'シルバー', 'ピンク', 'アイスブルー', 'マザーオブパール', 'インテンスホワイト'];
    for (const color of lightColors) {
      if (dialName.includes(color)) return 'ライト';
    }
    const darkColors = ['ブラック', 'グレー', 'スレート', 'ダーク', 'インテンスブラック'];
    for (const color of darkColors) {
      if (dialName.includes(color)) return 'ダーク';
    }
    return 'カラー';
  }

  // Helper to check if dial has gem
  function dialHasGem(dialName) {
    if (!dialName) return false;
    return dialName.includes('ダイヤ') || dialName.includes('宝石');
  }

  // Get dial signature from model name
  function getDialSignature(modelName) {
    const signatures = {
      'デイトジャスト': 'DATEJUST',
      'デイデイト': 'DAY-DATE',
      'サブマリーナー': 'SUBMARINER',
      'シードゥエラー': 'SEA-DWELLER',
      'ディープシー': 'DEEPSEA',
      'コスモグラフ デイトナ': 'COSMOGRAPH DAYTONA',
      'デイトナ': 'DAYTONA',
      'GMT': 'GMT-MASTER II',
      'エクスプローラー': 'EXPLORER',
      'ヨットマスター': 'YACHT-MASTER',
      'スカイドゥエラー': 'SKY-DWELLER',
      'オイスター パーペチュアル': 'OYSTER PERPETUAL',
      'レディ デイトジャスト': 'LADY-DATEJUST',
      'ランドドゥエラー': 'LAND-DWELLER',
      '1908': '1908'
    };
    for (const [jp, en] of Object.entries(signatures)) {
      if (modelName.includes(jp)) return en;
    }
    return modelName.split(' ')[0].toUpperCase();
  }

  // Parse material from spec text
  function parseMaterial(specText) {
    if (!specText) return '';
    if (specText.includes('オイスタースチール') && specText.includes('ホワイトゴールド')) {
      return 'ホワイトロレゾール';
    }
    if (specText.includes('オイスタースチール') && specText.includes('イエローゴールド')) {
      return 'イエローロレゾール';
    }
    if (specText.includes('オイスタースチール') && specText.includes('エバーローズゴールド')) {
      return 'エバーローズロレゾール';
    }
    if (specText.includes('オイスタースチール')) return 'オイスタースチール';
    if (specText.includes('ホワイトゴールド')) return 'ホワイトゴールド';
    if (specText.includes('イエローゴールド')) return 'イエローゴールド';
    if (specText.includes('エバーローズゴールド')) return 'エバーローズゴールド';
    if (specText.includes('プラチナ')) return 'プラチナ';
    return '';
  }

  // Parse size from spec text
  function parseSize(specText) {
    if (!specText) return '';
    const match = specText.match(/(\d+)\s*mm/);
    return match ? `${match[1]} mm` : '';
  }

  // Click navigation button by name
  async function clickNavButton(buttonName) {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => {
      const text = b.textContent?.trim();
      return text === buttonName || text?.includes(buttonName);
    });
    if (btn) {
      btn.click();
      await delay(2500);
      return true;
    }
    return false;
  }

  // Get spec text from page
  function getSpecText() {
    const paragraphs = document.querySelectorAll('p');
    for (const p of paragraphs) {
      const text = p.textContent || '';
      if (text.includes('mm') && (text.includes('オイスター') || text.includes('ゴールド') || text.includes('プラチナ'))) {
        return text.trim();
      }
    }
    return '';
  }

  // Get price from page
  function getPrice() {
    const pageText = document.body.textContent || '';
    const priceMatch = pageText.match(/¥\s*([\d,]+)/);
    return priceMatch ? priceMatch[1].replace(/,/g, '') : '';
  }

  // Get reference number from URL
  function getReferenceNo() {
    const hash = window.location.hash;
    const refMatch = hash.match(/m[\d]+-[\d]+/);
    return refMatch ? refMatch[0] : '';
  }

  // Generate and download CSV
  function downloadCSV(data) {
    const headers = [
      'ModelName', 'ReferenceNo', 'CaseMaterial', 'CaseSize', 'DialSignature',
      'BezelPattern', 'DialBaseColor', 'DialType', 'DialPattern', 'DialHasGem',
      'BraceletPattern', 'BuybackPrice'
    ];

    const csvRows = [headers.join(',')];

    for (const row of data) {
      const values = headers.map(header => {
        const value = row[header] || '';
        const escaped = String(value).replace(/"/g, '""');
        return /[,"\n]/.test(escaped) ? `"${escaped}"` : escaped;
      });
      csvRows.push(values.join(','));
    }

    const csvContent = '\uFEFF' + csvRows.join('\n'); // BOM for Excel
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const timestamp = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rolex_configurations_${timestamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    sendLog(`CSV downloaded with ${data.length} entries`, 'success');
  }

  // Close any open dialog
  async function closeDialog() {
    const closeBtn = document.querySelector('button[aria-label*="ポップインを閉じる"]');
    if (closeBtn) {
      closeBtn.click();
      await delay(1000);
      await waitForDialogClose();
    }
  }

  // Main extraction function
  async function runExtraction() {
    shouldStop = false;
    sendLog('=== Rolex Config Extractor Starting ===', 'info');
    const allData = [];

    // Get all model cards with "設定する" buttons
    const modelButtons = Array.from(document.querySelectorAll('button'))
      .filter(btn => btn.textContent?.includes('設定する'));

    const totalModels = modelButtons.length;
    sendLog(`Found ${totalModels} models`, 'info');
    sendProgress(0, totalModels, '', 'スキャン中...', 0);

    for (let i = 0; i < totalModels; i++) {
      if (shouldStop) {
        sendLog('Extraction stopped by user', 'warning');
        break;
      }

      // Re-query buttons as DOM may have changed
      const currentButtons = Array.from(document.querySelectorAll('button'))
        .filter(btn => btn.textContent?.includes('設定する'));

      if (!currentButtons[i]) {
        sendLog(`Button ${i} not found, skipping`, 'warning');
        continue;
      }

      const btn = currentButtons[i];
      const modelCard = btn.closest('li');
      if (!modelCard) continue;

      const modelNameEl = modelCard.querySelector('h2');
      const modelName = modelNameEl ? modelNameEl.textContent.trim() : `Model ${i + 1}`;

      sendProgress(i + 1, totalModels, modelName, '設定ダイアログを開く...', allData.length);
      sendLog(`[${i + 1}/${totalModels}] Processing: ${modelName}`, 'info');

      try {
        // Click to open configuration dialog
        btn.click();
        await delay(3000);

        // Get initial info
        const specText = getSpecText();
        const price = getPrice();
        let referenceNo = getReferenceNo();

        sendLog(`  Spec: ${specText.substring(0, 50)}...`, '');
        sendLog(`  Price: ¥${price}`, '');

        // Navigate to dial step
        sendProgress(i + 1, totalModels, modelName, 'ダイアルステップへ移動中...', allData.length);

        // Try each navigation step
        const navSteps = ['素材', 'ベゼル', 'ブレスレット', 'ダイアル'];
        for (const step of navSteps) {
          if (shouldStop) break;
          const clicked = await clickNavButton(step);
          if (clicked) {
            sendLog(`  Navigated to: ${step}`, '');
          }
        }

        // Wait for dial step to be fully loaded
        sendProgress(i + 1, totalModels, modelName, 'ダイアル読み込み待機中...', allData.length);
        const onDialStep = await waitForStep('dial', 12000);

        if (!onDialStep) {
          sendLog(`  Could not reach dial step, trying alternative approach`, 'warning');
        }

        // Wait extra for DOM to stabilize
        await delay(2000);

        // Get dial options
        const dialOptions = await getDialOptions(10000);
        sendLog(`  Found ${dialOptions.length} dial options`, dialOptions.length > 0 ? 'success' : 'warning');

        // Update reference from final URL
        referenceNo = getReferenceNo() || referenceNo;

        // Parse info
        const baseMaterial = parseMaterial(specText);
        const baseSize = parseSize(specText);
        const dialSignature = getDialSignature(modelName);

        // Create entries for each dial option
        if (dialOptions.length > 0) {
          for (const dial of dialOptions) {
            allData.push({
              ModelName: modelName,
              ReferenceNo: referenceNo,
              CaseMaterial: baseMaterial,
              CaseSize: baseSize,
              DialSignature: dialSignature,
              BezelPattern: '',
              DialBaseColor: dial,
              DialType: getDialType(dial),
              DialPattern: '',
              DialHasGem: dialHasGem(dial) ? 'TRUE' : 'FALSE',
              BraceletPattern: '',
              BuybackPrice: price
            });
          }
          sendLog(`  Added ${dialOptions.length} entries`, 'success');
        } else {
          // Fallback: create single entry with no dial info
          allData.push({
            ModelName: modelName,
            ReferenceNo: referenceNo,
            CaseMaterial: baseMaterial,
            CaseSize: baseSize,
            DialSignature: dialSignature,
            BezelPattern: '',
            DialBaseColor: '',
            DialType: '',
            DialPattern: '',
            DialHasGem: 'FALSE',
            BraceletPattern: '',
            BuybackPrice: price
          });
          sendLog(`  Added 1 fallback entry (no dials found)`, 'warning');
        }

        sendProgress(i + 1, totalModels, modelName, 'ダイアログを閉じる...', allData.length);

        // Close dialog
        await closeDialog();
        sendLog(`  Dialog closed`, '');

      } catch (error) {
        sendLog(`  Error processing ${modelName}: ${error.message}`, 'error');
        await closeDialog();
      }

      // Wait before next model
      await delay(2000);
    }

    sendLog(`\n=== Extraction Complete ===`, 'info');
    sendLog(`Total entries: ${allData.length}`, 'success');

    // Notify side panel of completion
    chrome.runtime.sendMessage({
      type: 'EXTRACTION_COMPLETE',
      count: allData.length
    }).catch(() => {});

    // Auto-download CSV
    if (allData.length > 0) {
      downloadCSV(allData);
    }

    return allData;
  }

  // Listen for messages
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    // Respond to ping
    if (request.action === 'ping') {
      sendResponse({ success: true, loaded: true });
      return true;
    }

    // Start extraction
    if (request.action === 'startExtraction') {
      sendLog('Received startExtraction message', 'info');
      shouldStop = false;

      runExtraction().then(data => {
        sendResponse({ success: true, count: data.length, data: data });
      }).catch(error => {
        sendLog(`Extraction error: ${error.message}`, 'error');
        chrome.runtime.sendMessage({
          type: 'EXTRACTION_ERROR',
          error: error.message
        }).catch(() => {});
        sendResponse({ success: false, error: error.message });
      });

      return true; // Keep message channel open
    }

    // Stop extraction
    if (request.action === 'stopExtraction') {
      shouldStop = true;
      sendLog('Stop requested', 'warning');
      sendResponse({ success: true });
      return true;
    }

    // Get status
    if (request.action === 'getStatus') {
      sendResponse({ running: !shouldStop });
      return true;
    }
  });

  sendLog('Content script loaded', 'info');
})();
