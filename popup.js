const proxySelect = document.getElementById('proxySelect');
const connectBtn = document.getElementById('connectBtn');
const disconnectBtn = document.getElementById('disconnectBtn');
const statusDiv = document.getElementById('status');
const currentIpSpan = document.getElementById('currentIp');
const refreshIpBtn = document.getElementById('refreshIp');

// Example: free proxy list API (some return newline list or JSON). Replace as needed.
const PROXY_LIST_API = 'https://api.proxyscrape.com/?request=getproxies&proxytype=http&timeout=5000&country=all&ssl=all&anonymity=all';

// public IP API
const IP_API = 'https://api.ipify.org?format=json';

async function fetchProxies() {
  try {
    const res = await fetch(PROXY_LIST_API);
    const text = await res.text();
    // many free lists return lines like "ip:port"
    const lines = text.split(/\r?\n/).filter(Boolean);
    // fill select
    proxySelect.innerHTML = '';
    lines.slice(0, 30).forEach(line => {
      const [host, port] = line.split(':');
      const opt = document.createElement('option');
      opt.value = JSON.stringify({ host, port, scheme: 'http' });
      opt.textContent = `${host}:${port}`;
      proxySelect.appendChild(opt);
    });
    statusDiv.textContent = `Loaded ${lines.length} proxies (showing first 30).`;
  } catch (err) {
    statusDiv.textContent = 'Proxy fetch failed: ' + err.message;
  }
}

async function getCurrentIp() {
  try {
    currentIpSpan.textContent = '...';
    const res = await fetch(IP_API);
    const j = await res.json();
    currentIpSpan.textContent = j.ip;
  } catch (err) {
    currentIpSpan.textContent = '-';
    statusDiv.textContent = 'IP fetch failed: ' + err.message;
  }
}

connectBtn.addEventListener('click', async () => {
  const selected = proxySelect.value;
  if (!selected) return;
  const proxy = JSON.parse(selected);
  statusDiv.textContent = 'Setting proxy...';
  chrome.runtime.sendMessage({ action: 'set-proxy', proxy }, (resp) => {
    statusDiv.textContent = 'Proxy applied. Refresh tab(s) to use it.';
    // small delay then check IP (note: if the proxy is slow or blocked, IP check may fail)
    setTimeout(getCurrentIp, 2000);
  });
});

disconnectBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'clear-proxy' }, (resp) => {
    statusDiv.textContent = 'Proxy cleared.';
    setTimeout(getCurrentIp, 1000);
  });
});

refreshIpBtn.addEventListener('click', getCurrentIp);

// on load
fetchProxies();
getCurrentIp();

// Listen for background messages if needed
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'proxy-set') {
    statusDiv.textContent = `Proxy set to ${msg.proxy.host}:${msg.proxy.port}`;
  } else if (msg.type === 'proxy-cleared') {
    statusDiv.textContent = 'Proxy cleared';
  }
});
