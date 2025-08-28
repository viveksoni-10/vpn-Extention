// background.js (service worker)
let previousConfig = null;

async function setProxy(proxy) {
  // proxy object: {host, port, scheme} e.g. {host:"1.2.3.4", port:8080, scheme:"http"}
  const config = {
    mode: "fixed_servers",
    rules: {
      singleProxy: {
        scheme: proxy.scheme || "http",
        host: proxy.host,
        port: parseInt(proxy.port, 10)
      },
      bypassList: ["<local>"]
    }
  };

  // Save previous so we can restore
  chrome.proxy.settings.get({ incognito: false }, (details) => {
    previousConfig = details.value || null;
    chrome.proxy.settings.set({ value: config, scope: 'regular' }, () => {
      console.log("Proxy set:", config);
      // notify popup
      chrome.runtime.sendMessage({ type: "proxy-set", proxy });
    });
  });
}

function clearProxy() {
  if (previousConfig) {
    chrome.proxy.settings.set({ value: previousConfig, scope: 'regular' }, () => {
      chrome.runtime.sendMessage({ type: "proxy-cleared" });
      console.log("Proxy restored to previous config");
    });
  } else {
    // set to direct (no proxy)
    chrome.proxy.settings.set({ value: { mode: "direct" }, scope: 'regular' }, () => {
      chrome.runtime.sendMessage({ type: "proxy-cleared" });
      console.log("Proxy cleared (direct)");
    });
  }
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.action === "set-proxy") {
    setProxy(msg.proxy);
    sendResponse({ status: "ok" });
  } else if (msg?.action === "clear-proxy") {
    clearProxy();
    sendResponse({ status: "ok" });
  }
  // Indicate async response (if needed)
  return true;
});
