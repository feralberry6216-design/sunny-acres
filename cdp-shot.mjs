// Take one screenshot of the game over CDP: launch headless Chrome, navigate,
// wait for window.__shotReady, capture a PNG. Usage:
//   node cdp-shot.mjs <url> <out.png>
// Plain `chrome --screenshot` does not run the game's requestAnimationFrame
// paints, so every shot came out blank; CDP is the working route.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

// The Playwright headless shell: /opt/meta-chromium/chrome refuses to start
// in this sandbox ("Hatch WebGL domain policy is required"), the plain
// headless shell starts fine.
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const PORT = 9223;
const [url, out] = process.argv.slice(2);
if (!url || !out) {
  console.error('usage: node cdp-shot.mjs <url> <out.png>');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  '--user-data-dir=/tmp/garden-chrome-profile',
  '--window-size=1280,720',
  'about:blank',
], { stdio: 'ignore' });

let target = null;
for (let i = 0; i < 60 && !target; i++) {
  await sleep(500);
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    target = list.find((t) => t.type === 'page');
  } catch { /* chrome not up yet */ }
}
if (!target) {
  console.error('no page target from chrome');
  chrome.kill();
  process.exit(1);
}

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});
let id = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id !== undefined && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
};
function send(method, params = {}) {
  const mid = ++id;
  return new Promise((resolve, reject) => {
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
}

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  let ready = false;
  for (let i = 0; i < 120 && !ready; i++) {
    await sleep(250);
    try {
      const r = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
      ready = r?.result?.value === true;
    } catch { /* transient */ }
  }
  // Let any final paint settle, then capture.
  await sleep(400);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(`shotReady: ${ready} -> ${out}`);
} finally {
  ws.close();
  chrome.kill();
}
process.exit(0);
