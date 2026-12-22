// Writes public/textures and public/environments: CC0 scans plus generated weave, flake and leather maps.
import fs from 'node:fs';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { source } from './sources.mjs';

const T = 'public/textures';
fs.mkdirSync(T, { recursive: true });
const webp = (img, name, quality = 88) => img.webp({ quality }).toFile(`${T}/${name}.webp`);
let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const raw = (n, fn) => { const b = Buffer.alloc(n * n * 3); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b.set(fn(x, y).map((v) => Math.max(0, Math.min(255, v))), (y * n + x) * 3); return sharp(b, { raw: { width: n, height: n, channels: 3 } }); };
// tiling height field -> normal map
const normals = (n, h, k) => raw(n, (x, y) => { const m = (v) => (v + n) % n, dx = (h(m(x - 1), y) - h(m(x + 1), y)) * k, dy = (h(x, m(y + 1)) - h(x, m(y - 1))) * k, l = Math.hypot(dx, dy, 1); return [127.5 + (127.5 * dx) / l, 127.5 + (127.5 * dy) / l, 127.5 + 127.5 / l]; });

const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(await source('CarConcept.glb'));
const mat = (n) => doc.getRoot().listMaterials().find((m) => m.getName() === n);
// 2/2 twill: 8x8 tows, each a rounded bundle of fibres
const N = 256, C = N / 8, over = (i, j) => (((i - j) % 4) + 4) % 4 < 2;
const tow = (x, y) => { const i = (x / C) | 0, j = (y / C) | 0, o = over(i, j), a = ((o ? x : y) % C) / C; return { o, h: Math.sin(Math.PI * a), f: 0.5 + 0.5 * Math.sin(((o ? x : y) * 2 * Math.PI) / 4) }; };
const flakes = Array.from({ length: 256 * 256 }, () => [(rnd() - 0.5) * 2, (rnd() - 0.5) * 2]);

// leather sample for the option buttons: the relief of the grain as a grey picture, tinted in CSS
const { data: relief, info } = await sharp(await source('leather_nor.jpg')).resize(256, 256).raw().toBuffer({ resolveWithObject: true });
const slope = Float32Array.from({ length: 256 * 256 }, (_, i) => relief[i * info.channels + 1] - 128), spread = Math.sqrt(slope.reduce((a, v) => a + v * v, 0) / slope.length);
const swatch = Buffer.from(Uint8Array.from(slope, (v) => Math.max(0, Math.min(255, 128 + (v / spread) * 22))));

await Promise.all([
  webp(sharp(swatch, { raw: { width: 256, height: 256, channels: 1 } }), 'leather-swatch', 82),
  webp(sharp(mat('Interior 1').getOcclusionTexture().getImage()).resize(1024, 1024).toColourspace('b-w'), 'cabin-ao', 80),
  webp(sharp(mat('Tiretread').getNormalTexture().getImage()), 'tread-normal', 92),
  webp(sharp(await source('leather_nor.jpg')).resize(512, 512), 'leather-normal', 92),
  webp(sharp(await source('walnut.jpg')).resize(1024, 1024).modulate({ brightness: 0.52, saturation: 1.15 }).linear(1.15, -12), 'walnut', 84),
  webp(sharp(await source('concrete.jpg')).modulate({ saturation: 0.12 }), 'concrete', 80),
  webp(sharp(await source('concrete_nor.jpg')), 'concrete-normal', 86),
  webp(raw(N, (x, y) => { const { o, h, f } = tow(x, y), v = (o ? 34 : 15) + 16 * h + 7 * f; return [v, v, v * 1.03]; }), 'carbon', 92),
  webp(normals(N, (x, y) => { const t = tow(x, y); return t.h * 5 + t.f * 0.35; }, 0.16), 'carbon-normal', 94),
  webp(raw(256, (x, y) => { const [a, b] = flakes[y * 256 + x], l = Math.hypot(a, b, 1.4); return [127.5 + (127.5 * a) / l, 127.5 + (127.5 * b) / l, 127.5 + (127.5 * 1.4) / l]; }), 'flake-normal', 98),
  webp((() => { const l = Array.from({ length: 512 }, () => rnd()); const s = l.map((_, i) => (l[(i + 511) % 512] + 2 * l[i] + l[(i + 1) % 512]) / 4); return raw(512, (x, y) => { const v = 150 + 105 * s[y] + (rnd() - 0.5) * 10; return [v, v, v]; }); })(), 'brushed', 90),
  // horizontal channels, two per tile (seat centres)
  webp(normals(128, (x, y) => 7 * Math.abs(Math.sin((2 * Math.PI * y) / 128)) ** 0.42, 0.9), 'channel-normal', 95),
  // perforated leather
  webp(normals(128, (x, y) => { const c = 16, j = (y / c) | 0, d = Math.hypot((((x + (j % 2) * (c / 2)) % c) - c / 2), (y % c) - c / 2); return d < 3.2 ? -2.6 * (1 - (d / 3.2) ** 4) : 0; }, 0.9), 'perforated-normal', 95),
]);
fs.mkdirSync('public/environments', { recursive: true });
fs.copyFileSync(await source('sunset.hdr'), 'public/environments/sunset.hdr');
console.log(fs.readdirSync(T).map((f) => `${f} ${(fs.statSync(`${T}/${f}`).size / 1024) | 0}K`).join('\n'));
