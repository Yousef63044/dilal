/**
 * Screenshot harness built on the Chrome DevTools Protocol.
 * Boots the app on an ephemeral port, then captures full-page PNGs with
 * optional localStorage (cart) and admin session cookie.
 *
 *   node scripts/shoot.mjs home=/ shop=/shop mobile=/|390
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

process.env.NODE_ENV = 'production';
const { createApp } = await import('../server/app.js');

const app = createApp();
const server = await new Promise((resolve) => {
  const s = app.listen(0, () => resolve(s));
});
const port = server.address().port;
const origin = `http://127.0.0.1:${port}`;
const outDir = process.env.SHOT_DIR || '/downloads/screens';
fs.mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- admin session token (cookie) -------------------------------------------
const loginRes = await fetch(`${origin}/api/admin/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ password: process.env.ADMIN_PASSWORD || 'dilal-admin' }),
});
const setCookie = loginRes.headers.getSetCookie?.()[0] ?? '';
const adminToken = setCookie.split(';')[0].split('=')[1] ?? '';

// --- chrome -----------------------------------------------------------------
const chromePath = process.env.CHROME_BIN || 'google-chrome';
const debugPort = 9333;
const profile = fs.mkdtempSync('/tmp/shoot-profile-');
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profile}`,
    '--window-size=1440,900',
    'about:blank',
  ],
  { stdio: 'ignore' }
);

async function targetWs() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const list = await fetch(`http://127.0.0.1:${debugPort}/json/list`).then((r) => r.json());
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error('chrome devtools did not start');
}

const wsUrl = await targetWs();
const ws = new WebSocket(wsUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

let msgId = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.id && pending.has(data.id)) {
    const { resolve, reject } = pending.get(data.id);
    pending.delete(data.id);
    if (data.error) reject(new Error(data.error.message));
    else resolve(data.result);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

await send('Page.enable');
await send('Network.enable');
await send('Runtime.enable');

const targets = process.argv.slice(2).map((arg) => {
  const [name, route = '/', width = '1440', opts = ''] = arg.split('|');
  return { name, route, width: Number(width), opts };
});

for (const target of targets) {
  const height = target.width < 500 ? 844 : 900;
  await send('Emulation.setDeviceMetricsOverride', {
    width: target.width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });

  // reset state
  await send('Network.clearBrowserCookies');
  await send('Page.navigate', { url: `${origin}/` });
  await sleep(700);
  await send('Runtime.evaluate', { expression: 'localStorage.clear()' });

  if (target.opts.includes('admin') && adminToken) {
    await send('Network.setCookie', {
      name: 'dilal_admin',
      value: adminToken,
      domain: '127.0.0.1',
      path: '/',
      httpOnly: true,
    });
  }

  if (target.opts.includes('cart')) {
    const items = JSON.stringify([
      { variantId: 1, quantity: 2, grind: 'تركي', slug: 'ethiopia-guji', name: 'إثيوبيا جوجي', variantLabel: '٢٥٠ جم', priceCents: 32000, image: '/img/products/ethiopia-guji-1.webp' },
      { variantId: 20, quantity: 1, grind: null, slug: 'v60-dripper', name: 'قمع ڤي ٦٠ سيراميك', variantLabel: 'مقاس ٠٢', priceCents: 65000, image: '/img/products/v60-dripper-1.webp' },
    ]);
    await send('Runtime.evaluate', {
      expression: `localStorage.setItem('dilal.cart.v1', ${JSON.stringify(items)})`,
    });
  }

  await send('Page.navigate', { url: `${origin}${target.route}` });
  await sleep(1200);

  // Walk the page so IntersectionObserver reveals fire and lazy images load,
  // then return to the top before capturing.
  await send('Runtime.evaluate', {
    expression: `(async () => {
      const step = Math.round(window.innerHeight * 0.8);
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise((r) => setTimeout(r, 400));
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 500));
    })()`,
    awaitPromise: true,
  });
  await sleep(600);

  // Fill the order-lookup form (React controlled inputs need the native setter).
  if (target.opts.includes('order')) {
    await send('Runtime.evaluate', {
      expression: `(() => {
        const input = document.querySelector('input.input');
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, '01012345678');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.closest('form').querySelector('button[type=submit]').click();
      })()`,
    });
    await sleep(1600);
  }

  const { data } = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    optimizeForSpeed: false,
  });
  const file = path.join(outDir, `${target.name}.png`);
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`${target.name}: ${file} (${Math.round(fs.statSync(file).size / 1024)} KB)`);
}

ws.close();
chrome.kill('SIGKILL');
server.close();
try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* chrome still holds it */ }
