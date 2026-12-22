// Drives the real site in Chrome and checks what unit tests cannot see. Needs `npm run dev`.
// usage: node scripts/check.mjs pages | pages phone | materials | views | flows     (each takes about a minute; two can run side by side)
import { finish, open, URL_BASE, visit } from './browser.mjs';

const part = process.argv[2] ?? 'pages', bad = []; let n = 0;
const ok = (pass, what) => { n++; if (!pass) { bad.push(what); console.log('  FAIL', what); } };
setTimeout(() => { console.log('Stopped after 90 s'); finish(1); }, 90000).unref();
const phone = part === 'pages' && process.argv[3] === 'phone';
const context = await open({ ...(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } }), acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }), page = await context.newPage();
page.on('console', (m) => m.type() === 'error' && ok(false, `console: ${m.text().slice(0, 200)}`));
page.on('pageerror', (e) => ok(false, `page error: ${e.message}`));
page.on('response', (r) => r.status() >= 400 && ok(false, `HTTP ${r.status()} ${r.url()}`));
const run = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms);
const go = async (path) => { await run((p) => document.querySelector(`a[href="${p}"]`).click(), path); await wait(900); }; // stays in the app, so the car is loaded once

const PATHS = ['/', '/configurator', '/interior', '/specifications', '/gallery', '/garage', '/summary'];
if (part === 'pages') {
  await visit(page, '/'); const links = new Set();
  for (const path of [...PATHS, '/nowhere']) {
    await run((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path); await wait(1300);
    const r = await run(() => ({
      text: document.body.innerText, title: document.title, h1: document.querySelectorAll('h1').length,
      nameless: [...document.querySelectorAll('button, a, input')].filter((e) => !(e.getAttribute('aria-label') || e.innerText?.trim() || e.labels?.length || e.querySelector('svg[aria-label]'))).map((e) => e.outerHTML.slice(0, 120)),
      links: [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')), alt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
      broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src), wide: Math.max(document.documentElement.scrollWidth, innerWidth) > outerWidth + 1,
    }));
    ok(r.h1 === 1 || (path === '/configurator' && r.h1 <= 1), `${path}: ${r.h1} h1 elements`); ok(!/\b(demo|prototype|coming soon|under development|placeholder|lorem ipsum)\b/i.test(r.text), `${path}: forbidden wording`);
    ok(!r.nameless.length, `${path}: controls without a name ${r.nameless[0]}`); ok(!r.broken.length, `${path}: broken images ${r.broken}`); ok(!r.alt, `${path}: images without alt`); ok(!r.wide, `${path}: scrolls sideways`); ok(r.title.includes('AURELIS'), `${path}: title`);
    r.links.forEach((l) => links.add(l));
  }
  for (const l of links) ok(PATHS.includes(l) || l.startsWith('/images/'), `link to unknown page ${l}`);
}
if (part === 'materials') {
  await visit(page, '/configurator');
  await run(() => { // helpers live in the page
    const a = window.aurelis, mats = () => { const m = {}; a.bridge.state().scene.traverse((o) => { for (const x of [o.material].flat()) if (x?.name) m[x.name] = x; }); return m; };
    window.look = () => Object.fromEntries(Object.entries(mats()).map(([k, m]) => [k, [m.color?.getHexString(), m.emissive?.getHexString(), m.metalness?.toFixed(2), m.roughness?.toFixed(2), m.clearcoat?.toFixed(2), m.map?.uuid, m.normalMap?.uuid].join()]));
    window.settled = async () => { const t = performance.now(), { info } = a.bridge.state().gl; let was = '', same = 0, frame = -1, still = 0; while (same < 5 && still < 6 && performance.now() - t < 6000) { await new Promise((r) => setTimeout(r, 60)); if (info.render.frame === frame) { still++; continue; } still = 0; frame = info.render.frame; const now = JSON.stringify(window.look()); same = now === was ? same + 1 : 0; was = now; } };
    window.pick = async (key, id) => { const before = window.look(); a.useConfiguration.getState().choose(key, id); await window.settled(); const after = window.look(); return Object.keys(after).filter((k) => after[k] !== before[k]).sort(); };
  });
  const data = await run(async () => (await import('/src/data/options.js')).GROUPS.map((g) => ({ key: g.key, initial: g.initial, options: g.options.map((o) => ({ id: o.id, hex: o.hex })) })));
  const allowed = { finish: ['paint'], wheelFinish: ['rim'], caliper: ['caliper', 'sport'], leather: ['leather', 'leatherCenter', 'leatherPlain', 'stitching'], stitching: ['stitching'], ambient: ['ambient'], trim: ['trim'] };
  for (const g of data) {
    const others = g.options.filter((o) => o.id !== g.initial), list = ['paint', 'leather', 'ambient'].includes(g.key) ? others.slice(0, 3) : others; // same code path for every colour
    for (const o of allowed[g.key] ? list : []) { const changed = await run(([k, id]) => window.pick(k, id), [g.key, o.id]); ok(changed.length > 0 && changed.every((c) => allowed[g.key].includes(c)), `${g.key} ${o.id} changed ${changed}`); }
    if (g.key === 'paint') for (const o of others) { await run((id) => window.aurelis.useConfiguration.getState().choose('paint', id), o.id); await wait(40); ok(await run((hex) => { let u; window.aurelis.bridge.state().scene.traverse((x) => { if (x.material?.name === 'paint') u = x.material.userData.sweep.uTo.value.getHexString(); }); return u === hex.slice(1).toLowerCase(); }, o.hex), `paint ${o.id} reaches the body`); }
    await run(() => window.aurelis.useConfiguration.getState().reset()); await run(() => window.settled());
  }
}
if (part === 'views') {
  await visit(page, '/configurator');
  let before = await run(() => { let c = 0; window.aurelis.bridge.state().scene.traverse((x) => { if (x.isMesh && ['rim', 'rimCarbon'].includes(x.material.name)) c += x.geometry.attributes.position.array.reduce((s, v) => s + v * v, 0); }); return Math.round(c); });
  const seen = new Set(); for (const o of ['multi', 'y-spoke', 'carbon', 'aero'].map((id) => ({ id }))) { await run((id) => window.aurelis.useConfiguration.getState().choose('wheels', id), o.id); const [tri, low] = await run(async (last) => { const count = () => { let c = 0; window.aurelis.bridge.state().scene.traverse((x) => { if (x.isMesh && ['rim', 'rimCarbon'].includes(x.material.name)) c += x.geometry.attributes.position.array.reduce((s, v) => s + v * v, 0); }); return c; }; for (let i = 0; i < 50 && Math.round(count()) === last; i++) await new Promise((r) => setTimeout(r, 100)); const { Box3 } = await import('/node_modules/.vite/deps/three.js').catch(() => ({})); const tri = Math.round(count()); let low = null; window.aurelis.bridge.state().scene.traverse((x) => { if (!x.isMesh) return;  if (x.material.name === 'tread' && Box3) low = Math.min(low ?? 9, new Box3().setFromObject(x, true).min.y); }); return [tri, low]; }, before); before = tri; ok(!seen.has(tri), `wheel ${o.id} has its own shape (${tri})`); seen.add(tri); ok(low === null || Math.abs(low) < 0.012, `wheel ${o.id} stands on the floor (${low})`); } 
  for (const [id, what] of [['aero', 'carbon'], ['performance', 'sport']]) { const seen = () => run((m) => { let v = false; window.aurelis.bridge.state().scene.traverse((o) => { if (o.name === (m === 'carbon' ? 'aero' : 'sport')) v = o.visible; }); return v; }, what); await run((p) => window.aurelis.useConfiguration.getState().togglePackage(p), id); await wait(250); ok(await seen(), `${id} package adds its parts`); await run((p) => window.aurelis.useConfiguration.getState().togglePackage(p), id); await wait(250); ok(!(await seen()), `${id} package can be removed`); }
  const eyes = new Set(); // camera presets and environments
  for (const v of ['Front', 'Front three-quarter', 'Side', 'Rear', 'Rear three-quarter', 'Wheels', 'Interior', 'Driver’s view']) { await page.getByRole('group', { name: 'Camera views' }).getByRole('button', { name: v === 'Driver’s view' ? /Driver/ : v, exact: v !== 'Driver’s view' }).click(); await wait(1900); const p = await run(() => window.aurelis.bridge.state().camera.position.toArray().map((x) => +x.toFixed(2))); ok(p[1] > 0.1, `${v} stays above the floor`); eyes.add(p.join()); }
  ok(eyes.size === 8, `eight different camera positions, saw ${eyes.size}`);
  for (const [i, e] of ['White Studio', 'Sunset', 'Night Showroom', 'Dark Studio'].entries()) { await page.getByRole('button', { name: e }).click(); await wait(1700); const w = await run(() => [...window.aurelis.studio.weights]); ok(w[(i + 1) % 4] > 0.98, `${e} fades in fully (${w.map((x) => x.toFixed(2))})`); }
}
if (part === 'flows') {
  const price = () => run(() => document.querySelector('[aria-live=polite].sr-only').textContent), store = (f, ...a) => run(([f, a]) => window.aurelis.useConfiguration.getState()[f](...a), [f, a]);
  await visit(page, '/configurator');
  ok((await price()) === '₹2,49,00,000', `base price ${await price()}`);
  await page.getByRole('radio', { name: /Rosso Corsa/ }).check({ force: true }); ok((await price()) === '₹2,51,75,000', `paint adds its price: ${await price()}`);
  for (const p of ['aero', 'performance', 'luxury', 'black']) await store('togglePackage', p);
  await store('choose', 'wheels', 'carbon'); await store('choose', 'leather', 'cognac');
  const full = await price(); ok(full === '₹2,85,00,000', `packages with overlaps: ${full}`);
  await page.getByRole('button', { name: 'Headlights', exact: true }).click(); ok(!(await run(() => window.aurelis.useVehicle.getState().headlights)), 'headlights switch off');
  const link = await run(() => window.aurelis.configuration.shareUrl(window.aurelis.useConfiguration.getState().config));
  await go('/summary'); ok((await price()) === full, 'summary shows the same total'); ok((await run(() => document.querySelector('#content').innerText)).includes('Carbon Edition'), 'summary lists the wheels');
  await page.getByRole('button', { name: 'Share Configuration' }).click(); await wait(200); ok((await run(() => navigator.clipboard.readText())) === link, 'share copies the link');
  for (const [button, file] of [['Download Configuration PDF', /\.pdf$/], ['Download Vehicle Wallpaper', /3840x2160\.jpg$/]]) { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.getByRole('button', { name: button }).click()]); ok(file.test(d.suggestedFilename()), d.suggestedFilename()); await wait(300); }
  await page.getByRole('button', { name: 'Save to Garage' }).click(); await page.getByLabel('Name', { exact: true }).fill('Track car'); await page.keyboard.press('Enter'); await wait(700);
  await store('reset'); ok((await price()) === '₹2,49,00,000', 'reset restores the base price');
  await visit(page, new URL(link).pathname + new URL(link).search); ok((await price()) === full, 'a shared link rebuilds the car'); ok(!(await page.url()).includes('?c='), 'the code leaves the address bar');
  await page.reload(); await page.waitForFunction(() => window.aurelis?.useVehicle.getState().revealed); ok((await price()) === full, 'the car survives a reload');
  await page.goto(`${URL_BASE}/summary?c=1zzz<script>`); await page.waitForFunction(() => window.aurelis?.useVehicle.getState().revealed); await wait(300); ok((await price()) === full, 'a bad link changes nothing');
  await go('/garage'); const cards = () => page.locator('main li:has(img)').count();
  ok((await cards()) === 1 && (await page.getByRole('heading', { name: 'Track car' }).count()) === 1, 'the saved car is in the garage');
  await page.getByRole('button', { name: 'Duplicate Track car' }).click(); await wait(400); ok((await cards()) === 2, 'duplicate adds a car');
  await page.getByRole('button', { name: 'Rename Track car copy' }).click(); await page.getByLabel('Configuration name').fill('Weekend car'); await page.keyboard.press('Enter'); await wait(200); ok((await page.getByRole('heading', { name: 'Weekend car' }).count()) === 1, 'rename keeps the new name');
  for (const name of ['Compare Track car', 'Compare Weekend car']) await page.getByRole('checkbox', { name }).check({ force: true }); await page.getByRole('button', { name: 'Compare', exact: true }).click(); await wait(200); ok((await page.getByRole('dialog').innerText()).includes('identical'), 'compare opens both cars'); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Delete Weekend car' }).click(); await page.getByRole('button', { name: 'Delete configuration' }).click(); await wait(700); ok((await cards()) === 1, 'delete removes one car after asking');
  await store('reset'); await page.getByRole('button', { name: 'Open and edit' }).click(); await wait(1200); ok(page.url().endsWith('/configurator') && (await price()) === full, 'reopening restores the car');
  await page.keyboard.press('s'); await wait(1200); ok(await run(() => window.aurelis.useVehicle.getState().showcase.on), 'S starts the showcase');
  await page.keyboard.press(' '); ok(!(await run(() => window.aurelis.useVehicle.getState().showcase.playing)), 'Space pauses');
  const [png] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.keyboard.press('p')]); ok(/landscape\.png$/.test(png.suggestedFilename()), 'P saves a PNG');
  await page.keyboard.press('Escape'); await wait(900); ok(await run(() => { const s = window.aurelis.useVehicle.getState(); return !s.showcase.on && s.mode === 'orbit'; }), 'Escape returns to the configurator');
}
console.log(`${part}: ${n - bad.length} of ${n} checks passed`);
finish(bad.length ? 1 : 0);
