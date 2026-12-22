// AURELIS identity as path data, shared by the SVG logo, the car's badges, screens and the PDF.
export const MONOGRAM = {
  size: 100,
  chevron: 'M50 5 L91 95 L78.5 95 L50 31.5 L21.5 95 L9 95 Z',
  blade: 'M50 46 L58.5 67 L50 95 L41.5 67 Z',
};
const L = {
  A: ['M0 20 L8.5 0 L17 20', 17], U: ['M0 0 V12.6 A7.4 7.4 0 0 0 14.8 12.6 V0', 14.8], R: ['M0 20 V0 H8.2 A5.6 5.6 0 0 1 8.2 11.2 H0 M7.6 11.2 L14 20', 14],
  E: ['M0 0 H12.4 M0 10 H11 M0 20 H12.4', 12.4], L: ['M0 0 V20 H11.4', 11.4], I: ['M0 0 V20', 0],
  S: ['M12.6 3.4 C11.4 1.2 9.3 0 6.7 0 C3.4 0 1 1.9 1 4.9 C1 11.6 13.2 8.2 13.2 15 C13.2 18 10.5 20 6.8 20 C3.7 20 1.3 18.7 0 16.2', 13.2],
  G: ['M17.2 4.6 A10 10 0 1 0 18.6 11.4 H11', 18.6], T: ['M0 0 H15 M7.5 0 V20', 15],
};
export const word = (text, gap = 13) => {
  let x = 0;
  const glyphs = [...text].map((c) => { if (c === ' ') { x += gap * 0.9; return null; } const [d, w] = L[c], g = { d, x }; x += w + gap; return g; }).filter(Boolean);
  return { glyphs, width: x - gap, height: 20 };
};
export const WORDMARK = word('AURELIS');

export function drawMonogram(ctx, x, y, size, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 100, size / 100); ctx.fillStyle = color;
  ctx.fill(new Path2D(MONOGRAM.chevron)); ctx.fill(new Path2D(MONOGRAM.blade)); ctx.restore();
}
/** Draws letters centred on x,y with cap height h. */
export function drawWord(ctx, text, x, y, h, color, weight = 1.7, gap) {
  const w = word(text, gap), s = h / 20;
  ctx.save(); ctx.translate(x - (w.width * s) / 2, y - h / 2); ctx.scale(s, s); ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  for (const g of w.glyphs) { ctx.save(); ctx.translate(g.x, 0); ctx.stroke(new Path2D(g.d)); ctx.restore(); }
  ctx.restore();
  return w.width * s;
}
