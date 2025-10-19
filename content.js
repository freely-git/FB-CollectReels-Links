(function() {
  
  function scrapeReelsLinks() {
    // 这就是你提到的关键选择器：查找所有 href 以 "/reel/" 开头的 <a> 标签
    const links = document.querySelectorAll('a[href^="/reel/"]');
    
    // 使用 Set 来自动处理重复的链接
    const urls = new Set();

    links.forEach(link => {
      try {
        // link.href 会自动将相对路径 "/reel/..." 转换为绝对路径
        // 例如：https://www.facebook.com/reel/4072981909610866/?...
        const url = new URL(link.href);
        
        // 我们只保留干净的链接，去掉后面的跟踪参数 (如 ?s=... &stack_idx=...)
        // 最终得到：https://www.facebook.com/reel/4072981909610866/
        const cleanUrl = url.origin + url.pathname;
        
        urls.add(cleanUrl);
      } catch (e) {
        // 忽略无效的 URL
      }
    });

    // 将 Set 转换回数组
    return Array.from(urls);
  }

  const scrapedData = scrapeReelsLinks();

  // 将抓取到的数据发送回 popup.js
  chrome.runtime.sendMessage({
    action: "reelsScraped",
    data: scrapedData
  });

})();