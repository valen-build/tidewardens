// Takes the entry's screenshots in headless Chrome through the DevTools protocol: serves game/,
// opens each scene from shots.json (?shot=<scene>), waits for the game to flag the frame ready,
// and saves a 1280x800 JPEG kept under the 256 KiB cap. Prints any page error it sees.
// Run: node tools/take-shots.mjs [outDir] [scene names...]   (default outDir: screenshots)
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const outDir = process.argv[2] ?? join(root, 'screenshots');
const only = process.argv.slice(3);
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8')).filter((s) => only.length === 0 || only.some((n) => s.name.includes(n) || s.query.includes(n)));
const PORT = 8123;
const DEBUG_PORT = 9333;
const MAX_BYTES = 256 * 1024;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(PORT)], { stdio: 'ignore' });
const profile = join(root, '.shots-tmp', 'profile');
mkdirSync(profile, { recursive: true });
const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${profile}`, '--window-size=1280,800', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(200);
  }
  throw new Error('Chrome did not open a page');
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    let id = 0;
    const waiting = new Map();
    const client = {
      send(method, params = {}) {
        id += 1;
        ws.send(JSON.stringify({ id, method, params }));
        return new Promise((res, rej) => waiting.set(id, { res, rej }));
      },
      close: () => ws.close(),
    };
    ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id && waiting.has(msg.id)) {
        const w = waiting.get(msg.id);
        waiting.delete(msg.id);
        if (msg.error) w.rej(new Error(msg.error.message));
        else w.res(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        console.error('page error:', msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
      } else if (msg.method === 'Runtime.consoleAPICalled' && (msg.params.type === 'error' || msg.params.type === 'warning')) {
        console.error(`console.${msg.params.type}:`, msg.params.args.map((a) => a.value ?? a.description).join(' '));
      }
    };
    ws.onopen = () => resolve(client);
    ws.onerror = reject;
  });
}

try {
  await sleep(400);
  const cdp = await connect(await target());
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  mkdirSync(outDir, { recursive: true });
  for (const shot of shots) {
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${shot.query}` });
    let ready = false;
    for (let i = 0; i < 150 && !ready; i += 1) {
      await sleep(100);
      const r = await cdp.send('Runtime.evaluate', { expression: 'globalThis.__shotReady === true', returnByValue: true });
      ready = r.result.value === true;
    }
    if (!ready) console.error(`${shot.name}: the scene never flagged ready`);
    let quality = 90;
    let bytes;
    for (;;) {
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: 1280, height: 800, scale: 1 } });
      bytes = Buffer.from(data, 'base64');
      if (bytes.length <= MAX_BYTES - 2048 || quality <= 40) break;
      quality -= 5;
    }
    writeFileSync(join(outDir, shot.name), bytes);
    console.log(`${shot.name}: ${bytes.length} bytes at quality ${quality}`);
  }
  cdp.close();
} finally {
  chrome.kill();
  server.kill();
  await sleep(300);
  rmSync(join(root, '.shots-tmp'), { recursive: true, force: true });
}
