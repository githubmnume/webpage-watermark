/* Lightweight service worker — storage helpers available if needed later */
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["configs", "lang"], (data) => {
    const patch = {};
    if (!Array.isArray(data.configs)) patch.configs = [];
    if (data.lang !== "zh" && data.lang !== "en") patch.lang = "zh";
    if (Object.keys(patch).length) chrome.storage.local.set(patch);
  });
});
