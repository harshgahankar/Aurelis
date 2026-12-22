import { jsPDF } from 'jspdf';
import { drawMonogram, drawWord } from '../assets/brand.js';
import { VEHICLE } from '../data/vehicles.js';
import { priceOf, referenceOf } from './configuration.js';
import { dateLabel, priceLabel, rupees } from './format.js';

const FONTS = [['manrope-400', 'Manrope', 'normal'], ['manrope-600', 'Manrope', 'bold'], ['manrope-ext-400', 'ManropeExt', 'normal'], ['manrope-ext-600', 'ManropeExt', 'bold'], ['cormorant-400', 'Cormorant', 'normal']];
export const REAR = 178 / 76; // shape of the second picture
const base64 = async (url) => {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const blob = await r.blob(); return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(blob); });
};
/** Two A4 pages: a cover with the visitor's own car, then every choice and its price. images: { front, rear } as JPEG data URLs, or null. */
export async function configurationPdf(config, images) {
  const files = await Promise.all(FONTS.map(([file]) => base64(`/fonts/${file}.ttf`)));
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true }), W = 210, M = 16, { base, lines, total } = priceOf(config), reference = referenceOf(config);
  FONTS.forEach(([file, family, style], i) => { doc.addFileToVFS(`${file}.ttf`, files[i]); doc.addFont(`${file}.ttf`, family, style); });
  doc.setProperties({ title: `Your ${VEHICLE.name}, ${reference}`, author: VEHICLE.brand });
  const text = (s, x, y, { size = 10, color = '#111111', bold = false, serif = false, right = false } = {}) => {
    const style = bold ? 'bold' : 'normal', runs = s.startsWith('₹') ? [['ManropeExt', '₹'], ['Manrope', s.slice(1)]] : [[serif ? 'Cormorant' : 'Manrope', s]]; // the rupee sign lives in a second font file
    doc.setFontSize(size); doc.setTextColor(color);
    const use = (f) => doc.setFont(f, f === 'Cormorant' ? 'normal' : style), widths = runs.map(([f, t]) => { use(f); return doc.getTextWidth(t); });
    let at = right ? x - widths.reduce((m, w) => m + w, 0) : x;
    runs.forEach(([f, t], i) => { use(f); doc.text(t, at, y); at += widths[i]; });
  };
  const brand = (x, y, color) => { const c = Object.assign(document.createElement('canvas'), { width: 1500, height: 260 }), g = c.getContext('2d'); drawMonogram(g, 0, 0, 260, color); drawWord(g, 'AURELIS', 870, 130, 104, color, 2.1); doc.addImage(c.toDataURL('image/png'), 'PNG', x, y, 46, 46 * (260 / 1500), undefined, 'FAST'); };

  doc.setFillColor('#080808'); doc.rect(0, 0, W, 297, 'F'); brand(M, 16, '#f5f2ec');
  text(`Your ${VEHICLE.name}`, M, 62, { size: 46, serif: true, color: '#f5f2ec' });
  if (images) doc.addImage(images.front, 'JPEG', 0, 82, W, 118.125, undefined, 'FAST');
  doc.setDrawColor('#c6a66b'); doc.setLineWidth(0.25); doc.line(M, 222, W - M, 222);
  [['Reference', reference], ['Date', dateLabel(Date.now())], ['Total price', rupees(total)]].forEach(([a, b], i) => { text(a, M + i * 66, 231, { size: 8.5, color: '#a3a3a3' }); text(b, M + i * 66, 238, { size: 11.5, bold: true, color: '#f5f2ec' }); });
  text(VEHICLE.tagline, M, 278, { size: 15, serif: true, color: '#e8d5ac' });

  doc.addPage(); doc.setFillColor('#f5f2ec'); doc.rect(0, 0, W, 297, 'F'); brand(M, 14, '#111111');
  text('Specification and price', M, 43, { size: 26, serif: true });
  let y = 54; doc.setDrawColor('#cdc8bd');
  const row = (a, b, price, note) => { doc.line(M, y - 5, W - M, y - 5); text(a, M, y, { size: 9, color: '#6a6760' }); text(b, 70, y, { size: 9.5 }); text(price, W - M, y, { size: 9.5, right: true }); if (note) text(note, 70, y + 3.6, { size: 7, color: '#6a6760' }); y += note ? 10.4 : 7.8; };
  row('Base price', VEHICLE.variant, rupees(base));
  for (const l of lines) row(l.label, l.value, priceLabel(l.price), l.includedBy && (l.price ? `Part paid by the ${l.includedBy}` : `Paid by the ${l.includedBy}`));
  doc.setDrawColor('#8a6d35'); doc.setLineWidth(0.5); doc.line(M, y - 4.5, W - M, y - 4.5); text('Total price', M, y + 3, { size: 13, bold: true }); text(rupees(total), W - M, y + 3, { size: 13, bold: true, right: true });
  const room = 281 - (y + 11), tall = Math.min(room, 76); // the second picture fills whatever the list leaves
  if (images && tall > 34) { const w = Math.min(W - 2 * M, tall * REAR); doc.addImage(images.rear, 'JPEG', M, 281 - w / REAR, w, w / REAR, undefined, 'FAST'); }
  text(`${reference}. AURELIS is a fictional marque; prices are part of the design study.`, M, 289, { size: 7, color: '#6a6760' });
  return { blob: doc.output('blob'), name: `aurelis-gt-${reference.toLowerCase()}.pdf` };
}
