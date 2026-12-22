// Opens the running dev server in a real, GPU-backed Chrome. Used by the render and check scripts.
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';

export const URL_BASE = process.env.AURELIS_URL ?? 'http://localhost:5178';
let server;
export async function open(options = {}) {
  server = await chromium.launchServer({ channel: 'chrome', args: process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : [] });
  const browser = await chromium.connect(server.wsEndpoint());
  return browser.newContext({ viewport: { width: 1280, height: 720 }, ...options });
}
/** Chrome can hang on close with a live WebGL page, so on Windows its process tree is ended directly. */
export function finish(code = 0) {
  const pid = server?.process().pid;
  if (pid) process.platform === 'win32' ? spawnSync('taskkill', ['/PID', String(pid), '/T', '/F']) : server.process().kill('SIGKILL');
  process.exit(code);
}
for (const e of ['uncaughtException', 'unhandledRejection']) process.on(e, (error) => { console.error(error.message ?? error); finish(1); });

/** Goes to a page and waits until the car is drawn with the lights on. */
export async function visit(page, path) {
  await page.goto(URL_BASE + path);
  await page.waitForFunction(() => window.aurelis && (window.aurelis.useVehicle.getState().revealed || window.aurelis.useVehicle.getState().mode === 'hidden'), null, { timeout: 60000 });
  await page.waitForTimeout(1200); await page.evaluate(() => window.aurelis.settle());
}
