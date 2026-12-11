(function () {
  const W = globalThis.Watermark;
  let lastHref = location.href;
  let paintTimer = null;

  async function refresh() {
    try {
      const { configs, lang } = await W.storage.getAll();
      const match = W.findBestMatch(location.hostname, configs);
      W.watermarkUI.paint(match, lang);
    } catch (err) {
      console.warn("[Webpage Watermark]", err);
    }
  }

  function scheduleRefresh() {
    clearTimeout(paintTimer);
    paintTimer = setTimeout(refresh, 50);
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.configs || changes.lang) scheduleRefresh();
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === "WATERMARK_REFRESH") {
      refresh().then(() => sendResponse({ ok: true }));
      return true;
    }
  });

  window.addEventListener("resize", scheduleRefresh);

  // SPA URL changes
  const pushState = history.pushState;
  const replaceState = history.replaceState;
  history.pushState = function () {
    const ret = pushState.apply(this, arguments);
    queueMicrotask(checkNav);
    return ret;
  };
  history.replaceState = function () {
    const ret = replaceState.apply(this, arguments);
    queueMicrotask(checkNav);
    return ret;
  };
  window.addEventListener("popstate", checkNav);

  function checkNav() {
    if (location.href !== lastHref) {
      lastHref = location.href;
      scheduleRefresh();
    }
  }

  // MutationObserver light poll for frameworks that don't touch history
  setInterval(() => {
    if (location.href !== lastHref) checkNav();
  }, 1000);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", refresh);
  } else {
    refresh();
  }
})();
