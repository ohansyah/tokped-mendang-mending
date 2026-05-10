/**
 * Tokopedia Product Tracker — background.js
 * Service worker: handles badge updates and cross-tab storage sync.
 */

chrome.runtime.onInstalled.addListener(() => {
  console.log("[TPT] Extension installed.");
  chrome.storage.local.get(["tpt_products"], (result) => {
    if (!result.tpt_products) {
      chrome.storage.local.set({ tpt_products: [] });
    }
  });
});

// Open product list as a full tab when requested from content script
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "tpt_open_list") {
    chrome.tabs.create({ url: chrome.runtime.getURL("popup.html") });
  }
});

// Update extension badge (icon counter) when storage changes
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.tpt_products) {
    const count = (changes.tpt_products.newValue || []).length;
    chrome.action.setBadgeText({ text: count > 0 ? String(count) : "" });
    chrome.action.setBadgeBackgroundColor({ color: "#e53935" });
  }
});
