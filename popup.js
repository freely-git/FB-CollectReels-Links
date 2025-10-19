// --- 获取所有 UI 元素 ---
const scrapeButton = document.getElementById('scrapeButton');
const copyButton = document.getElementById('copyButton');
const status = document.getElementById('status');
const results = document.getElementById('results');

// --- 新增：自动滚动 UI 元素 ---
const scrollIntervalInput = document.getElementById('scrollInterval');
const toggleScrollButton = document.getElementById('toggleScrollButton');

// --- 默认禁用复制按钮 ---
copyButton.disabled = true;

// -----------------------------------------------------------------
// 自动滚动逻辑
// -----------------------------------------------------------------

// 这是将要被注入到 Facebook 页面执行的函数
// 它检查 window 对象上是否已存在一个滚动ID
function checkScrollStatus() {
  return !!window.myReelsScrollerIntervalId; // 返回 true 或 false
}

// 这是被注入页面以“切换”滚动状态的函数
function toggleScrollLogic(intervalSeconds) {
  if (window.myReelsScrollerIntervalId) {
    // --- 如果正在滚动：停止 ---
    clearInterval(window.myReelsScrollerIntervalId);
    delete window.myReelsScrollerIntervalId;
    console.log('FB Reels Scraper: 自动滚动已停止。');
    return false; // 返回 "未在滚动"
  } else {
    // --- 如果未在滚动：开始 ---
    let intervalMs = parseInt(intervalSeconds, 10) * 1000;
    if (isNaN(intervalMs) || intervalMs < 1000) {
      intervalMs = 5000; // 默认 5 秒
    }

    // 立即滚动一次
    window.scrollTo(0, document.body.scrollHeight);

    // 设置定时器
    window.myReelsScrollerIntervalId = setInterval(() => {
      window.scrollTo(0, document.body.scrollHeight);
      console.log('FB Reels Scraper: 自动滚动中...');
    }, intervalMs);

    console.log(`FB Reels Scraper: 自动滚动已启动，间隔 ${intervalMs} ms。`);
    return true; // 返回 "正在滚动"
  }
}

// 更新滚动按钮的样式和文本
function updateScrollButton(isScrolling) {
  if (isScrolling) {
    toggleScrollButton.textContent = "停止自动滚动";
    toggleScrollButton.classList.add('scrolling');
  } else {
    toggleScrollButton.textContent = "开始自动滚动";
    toggleScrollButton.classList.remove('scrolling');
  }
}

// 插件弹出窗口加载时执行
document.addEventListener('DOMContentLoaded', () => {
  // 1. 加载保存的间隔时间
  chrome.storage.local.get(['scrollInterval'], (result) => {
    if (result.scrollInterval) {
      scrollIntervalInput.value = result.scrollInterval;
    }
  });

  // 2. 检查当前标签页是否已在滚动
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs.length === 0) return;
    const tabId = tabs[0].id;

    chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: checkScrollStatus
    }, (injectionResults) => {
      // executeScript 的结果是一个数组
      if (injectionResults && injectionResults[0]) {
        const isScrolling = injectionResults[0].result;
        updateScrollButton(isScrolling);
      }
    });
  });
});

// "开始/停止滚动" 按钮的点击事件
toggleScrollButton.addEventListener('click', () => {
  const interval = scrollIntervalInput.value;
  
  // 保存设置
  chrome.storage.local.set({ scrollInterval: interval });

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs.length === 0) return;
    const tabId = tabs[0].id;

    // 注入“切换”脚本
    chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: toggleScrollLogic,
      args: [interval] // 将间隔时间作为参数传递
    }, (injectionResults) => {
      if (injectionResults && injectionResults[0]) {
        const isNowScrolling = injectionResults[0].result;
        updateScrollButton(isNowScrolling);
      }
    });
  });
});


// -----------------------------------------------------------------
// 采集和复制逻辑 (与之前相同)
// -----------------------------------------------------------------

scrapeButton.addEventListener('click', () => {
  scrapeButton.disabled = true;
  copyButton.disabled = true;
  scrapeButton.textContent = "采集中...";
  results.value = "";
  status.textContent = "正在抓取，请稍候...";

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.scripting.executeScript(
      {
        target: { tabId: tabs[0].id },
        files: ['content.js']
      },
      () => {
        if (chrome.runtime.lastError) {
          status.textContent = "错误：" + chrome.runtime.lastError.message;
          scrapeButton.disabled = false;
          scrapeButton.textContent = "开始采集";
          copyButton.disabled = true; 
        }
      }
    );
  });
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "reelsScraped") {
    if (message.data && message.data.length > 0) {
      results.value = message.data.join('\n');
      status.textContent = `成功采集到 ${message.data.length} 个链接！`;
      copyButton.disabled = false;
    } else {
      results.value = "";
      status.textContent = "没有找到 Reels 链接。请确保在 Reels 页面。";
      copyButton.disabled = true;
    }
    scrapeButton.disabled = false;
    scrapeButton.textContent = "开始采集";
  }
});

copyButton.addEventListener('click', () => {
  const textToCopy = results.value;
  if (!textToCopy) return;

  navigator.clipboard.writeText(textToCopy).then(() => {
    const originalText = copyButton.textContent;
    copyButton.textContent = "复制成功!";
    copyButton.disabled = true;
    setTimeout(() => {
      copyButton.textContent = originalText;
      copyButton.disabled = false;
    }, 2000);
  }).catch(err => {
    console.error("复制失败: ", err);
    // ... (错误处理)
  });
});