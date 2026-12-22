// Renders every still on the site from the live 3D car. Needs `npm run dev` running.
// usage: node scripts/render-images.mjs [gallery] [options] [drawings] [picture id…]   (default: all pictures)
import fs from 'node:fs';
import sharp from 'sharp';
import { GALLERY } from '../src/data/gallery.js';
import { finish, open, visit } from './browser.mjs';

const jobs = process.argv.length > 2 ? process.argv.slice(2) : ['gallery', 'options', 'drawings'];
for (const d of ['gallery', 'options', 'drawings']) fs.mkdirSync(`public/images/${d}`, { recursive: true });
setTimeout(() => { console.error('Stopped: rendering took longer than two minutes.'); finish(1); }, 120000).unref();
const page = await (await open()).newPage();
page.on('pageerror', (e) => console.error('page error:', e.message));
await visit(page, '/configurator');
const take = async ({ cfg = {}, env = 'dark', view, size: [width, height], wait = 1500 }) => {
  await page.evaluate(({ cfg, env, view }) => { const a = window.aurelis; a.useConfiguration.getState().load({ ...a.configuration.DEFAULT_CONFIG, ...cfg }); a.useVehicle.setState({ environment: env, mode: 'orbit', ...(typeof view === 'string' ? { view } : {}) }); a.wake(4000); }, { cfg, env, view });
  await page.waitForTimeout(wait);
  const url = await page.evaluate((o) => window.aurelis.capture({ ...o, type: 'image/png' }), { view, width, height });
  return sharp(Buffer.from(url.split(',')[1], 'base64'));
};
let env = 'dark', bytes = 0;
for (const g of GALLERY.filter((x) => jobs.includes('gallery') || jobs.includes(x.id))) {
  const img = await take({ ...g, wait: g.env === env ? 1200 : 3000 }); env = g.env;
  for (const [suffix, w] of [['', g.size[0]], ['-small', g.size[0] / 2]]) bytes += (await img.clone().resize(w).webp({ quality: suffix ? 80 : 84, effort: 4 }).toFile(`public/images/gallery/${g.id}${suffix}.webp`)).size;
}
if (jobs.includes('options')) {
  bytes += (await (await take({ view: 'hero', size: [1920, 1080], wait: 2600 })).webp({ quality: 82 }).toFile('public/images/fallback.webp')).size;
  const wheel = { kind: 'orbit', az: 90, el: 1, dist: 2.35, at: [0.9, 0.44, 1.551], fit: 1.08, fov: 24 }, seat = { kind: 'cabin', eye: [0.34, 1.04, 0.92], at: [0.0, 0.76, 0.0], fov: 46 };
  for (const id of ['aero', 'multi', 'y-spoke', 'carbon']) await (await take({ view: wheel, cfg: { paint: 'obsidian', wheels: id }, size: [576, 432], wait: 1700 })).webp({ quality: 82 }).toFile(`public/images/options/wheel-${id}.webp`);
  await page.evaluate(() => window.aurelis.useVehicle.setState({ view: 'seats' }));
  for (const id of ['comfort', 'sport', 'performance']) await (await take({ view: seat, cfg: { leather: 'cognac', stitching: 'white', seats: id }, size: [576, 432] })).webp({ quality: 82 }).toFile(`public/images/options/seat-${id}.webp`);
}
if (jobs.includes('drawings')) {
  await page.evaluate(() => { const a = window.aurelis; a.useConfiguration.getState().reset(); }); await page.waitForTimeout(800);
  for (const s of ['side', 'front', 'rear', 'top']) { const url = await page.evaluate((v) => window.aurelis.blueprint(v, 900), s), img = sharp(Buffer.from(url.split(',')[1], 'base64')), { width } = await img.metadata(); bytes += (await img.resize(Math.round(width / 2)).linear([1, 1, 1, 1.9], [0, 0, 0, 0]).webp({ quality: 80, alphaQuality: 90 }).toFile(`public/images/drawings/${s}.webp`)).size; }
}
console.log(`Rendered ${jobs.join(', ')}: ${(bytes / 1e6).toFixed(1)} MB`);
finish();
