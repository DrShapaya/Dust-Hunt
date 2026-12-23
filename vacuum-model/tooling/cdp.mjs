// Minimal Chrome DevTools Protocol driver used for visual checks and recordings.
// It is a development tool only: nothing here is bundled into the game.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function launch({ width = 390, height = 844, port = 0, headed = false } = {}) {
  const chrome = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
  if (!chrome) throw new Error('Chrome executable not found');
  const debugPort = port || 9200 + Math.floor(Math.random() * 500);
  const profile = mkdtempSync(path.join(tmpdir(), 'dh-cdp-'));
  const args = [
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--mute-audio',
    '--disable-extensions',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    `--window-size=${width},${height}`,
    headed ? '--start-maximized' : '--headless=new',
    'about:blank',
  ];
  const child = spawn(chrome, args, { stdio: 'ignore', detached: false });
  const base = `http://127.0.0.1:${debugPort}`;
  let version = null;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch(`${base}/json/version`);
      if (response.ok) {
        version = await response.json();
        break;
      }
    } catch {
      // browser still starting
    }
    await sleep(100);
  }
  if (!version) {
    child.kill();
    throw new Error('Chrome did not expose a debugging endpoint');
  }
  const target = await createTarget(base);
  const session = new Session(target.webSocketDebuggerUrl);
  await session.ready;
  await session.send('Page.enable');
  await session.send('Runtime.enable');
  await session.send('Log.enable');
  await session.setViewport(width, height);
  return {
    session,
    base,
    port: debugPort,
    chrome,
    async close() {
      try {
        await fetch(`${base}/json/close/${target.id}`);
      } catch {
        // ignore
      }
      session.close();
      child.kill();
    },
  };
}

async function createTarget(base) {
  const response = await fetch(`${base}/json/new?about:blank`, { method: 'PUT' });
  if (!response.ok) throw new Error(`Unable to open a tab: ${response.status}`);
  return response.json();
}

class Session {
  constructor(url) {
    this.url = url;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.socket = new WebSocket(url);
      this.socket.addEventListener('open', () => resolve());
      this.socket.addEventListener('error', (event) => reject(new Error(String(event?.message || 'socket error'))));
      this.socket.addEventListener('message', (event) => this.receive(JSON.parse(event.data)));
    });
  }

  receive(message) {
    if (message.id && this.pending.has(message.id)) {
      const { resolve, reject } = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) reject(new Error(`${message.error.message} (${message.error.code})`));
      else resolve(message.result);
      return;
    }
    if (message.method) {
      for (const listener of this.listeners.get(message.method) || []) listener(message.params);
    }
  }

  on(method, listener) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(listener);
  }

  send(method, params = {}) {
    const id = this.nextId;
    this.nextId += 1;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async setViewport(width, height, deviceScaleFactor = 2) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor,
      mobile: true,
      screenWidth: width,
      screenHeight: height,
    });
  }

  async navigate(url) {
    const loaded = new Promise((resolve) => {
      this.on('Page.loadEventFired', resolve);
    });
    await this.send('Page.navigate', { url });
    await Promise.race([loaded, sleep(15000)]);
  }

  async eval(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression: `(() => { ${expression} })()`,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      const detail = result.exceptionDetails.exception?.description || result.exceptionDetails.text;
      throw new Error(detail);
    }
    return result.result.value;
  }

  async waitFor(expression, { timeout = 15000, interval = 100 } = {}) {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      const value = await this.eval(`return (${expression});`);
      if (value) return value;
      await sleep(interval);
    }
    throw new Error(`Timed out waiting for ${expression}`);
  }

  async screenshot(file, { clip = null } = {}) {
    const params = { format: 'png', captureBeyondViewport: false };
    if (clip) params.clip = { ...clip, scale: 1 };
    const { data } = await this.send('Page.captureScreenshot', params);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(data, 'base64'));
    return file;
  }

  async click(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', clickCount: 0 });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }

  close() {
    try {
      this.socket.close();
    } catch {
      // ignore
    }
  }
}

export { sleep };
