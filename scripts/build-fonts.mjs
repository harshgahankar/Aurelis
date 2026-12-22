// The PDF needs plain TrueType files. This unpacks the WOFF files (zlib-compressed TrueType) from the @fontsource packages.
import fs from 'node:fs';
import { inflateSync } from 'node:zlib';

const FONTS = { 'manrope-400': 'manrope/files/manrope-latin-400-normal', 'manrope-600': 'manrope/files/manrope-latin-600-normal', 'manrope-ext-400': 'manrope/files/manrope-latin-ext-400-normal', 'manrope-ext-600': 'manrope/files/manrope-latin-ext-600-normal', 'cormorant-400': 'cormorant-garamond/files/cormorant-garamond-latin-400-normal' };
fs.mkdirSync('public/fonts', { recursive: true });
for (const [name, path] of Object.entries(FONTS)) {
  const woff = fs.readFileSync(`node_modules/@fontsource/${path}.woff`), n = woff.readUInt16BE(12), power = Math.floor(Math.log2(n));
  if (woff.toString('latin1', 0, 4) !== 'wOFF') throw new Error(`${path} is not a WOFF file`);
  const head = Buffer.alloc(12 + n * 16), parts = [head]; let at = head.length;
  woff.copy(head, 0, 4, 8); head.writeUInt16BE(n, 4); head.writeUInt16BE(16 * 2 ** power, 6); head.writeUInt16BE(power, 8); head.writeUInt16BE(16 * (n - 2 ** power), 10);
  for (let i = 0; i < n; i++) {
    const e = 44 + i * 20, [offset, packed, size] = [4, 8, 12].map((k) => woff.readUInt32BE(e + k)), raw = woff.subarray(offset, offset + packed), table = packed < size ? inflateSync(raw) : raw, r = 12 + i * 16;
    woff.copy(head, r, e, e + 4); woff.copy(head, r + 4, e + 16, e + 20); head.writeUInt32BE(at, r + 8); head.writeUInt32BE(size, r + 12);
    parts.push(table, Buffer.alloc(-size & 3)); at += size + (-size & 3);
  }
  fs.writeFileSync(`public/fonts/${name}.ttf`, Buffer.concat(parts)); console.log(name, at);
}
