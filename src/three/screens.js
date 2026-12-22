// Canvas-drawn textures: badges, number plate, displays, lamp internals and tyre lettering.
import * as THREE from 'three';
import { drawMonogram, drawWord } from '../assets/brand.js';

const canvas = (w, h, draw, { srgb = true, flipY = false } = {}) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = flipY; t.anisotropy = 8;
  return t;
};
const mono = (ctx, text, x, y, size, color, align = 'left', weight = 400) => { ctx.font = `${weight} ${size}px "IBM Plex Mono", monospace`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(text, x, y); };

export const badgeTexture = () => canvas(256, 256, (c) => drawMonogram(c, 28, 28, 200, '#fff'), { flipY: true });
export const letteringTexture = () => canvas(1024, 96, (c, w, h) => drawWord(c, 'AURELIS', w / 2, h / 2, 54, '#fff', 2.6, 26), { flipY: true });
export const plateTexture = () => canvas(512, 128, (c, w, h) => { c.fillStyle = '#0a0a0a'; c.fillRect(0, 0, w, h); drawWord(c, 'AURELIS', w / 2, h / 2, 34, '#d9c79c', 2.2, 15); });
export const capTexture = () => canvas(256, 256, (c) => { c.fillStyle = '#0a0a0a'; c.fillRect(0, 0, 256, 256); drawMonogram(c, 62, 58, 132, '#d8c290'); });
export const caliperTexture = (color) => canvas(512, 96, (c, w, h) => drawWord(c, 'AURELIS', w / 2, h / 2, 46, color, 3.2, 14), { flipY: true });
export const tyreTexture = () => canvas(4096, 128, (c, w, h) => { for (const x of [w * 0.25, w * 0.75]) { drawWord(c, 'AURELIS', x, h / 2, 58, '#d8d6d0', 3.4, 14); mono(c, '305/30 ZR21', x + 560, h / 2 + 15, 42, '#8c8b88', 'center', 500); } });

/** Lamp internals: a bright signature blade over four projector modules. u runs outward, v upward. */
export const headlampTexture = () => canvas(1024, 256, (c, w, h) => {
  c.fillStyle = '#030303'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; c.fillRect(0, h * 0.74, w, h * 0.2);
  for (let i = 0; i < 4; i++) {
    const x = w * (0.32 + i * 0.165), y = h * 0.38, g = c.createRadialGradient(x, y, 4, x, y, 62);
    g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#c9d6ea'); g.addColorStop(0.62, '#3a4048'); g.addColorStop(1, '#030303');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 66, 56, 0, 0, 7); c.fill();
  }
}, { flipY: true });

export const clusterTexture = () => canvas(1024, 256, (c, w, h) => {
  c.fillStyle = '#020203'; c.fillRect(0, 0, w, h);
  const gold = '#e8d5ac', dim = '#6d675b';
  c.textBaseline = 'alphabetic';
  c.font = '300 128px "Manrope Variable", sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('0', w / 2, 150);
  mono(c, 'km/h', w / 2, 190, 22, dim, 'center');
  c.lineWidth = 5;
  for (let i = 0; i <= 40; i++) { const x = 232 + i * 14, on = i < 5; c.strokeStyle = i > 34 ? '#b8241f' : on ? gold : '#39362f'; c.beginPath(); c.moveTo(x, 34); c.lineTo(x, i % 5 ? 46 : 54); c.stroke(); }
  mono(c, 'P', 330, 146, 60, gold, 'center', 500);
  mono(c, 'R N D', 330, 188, 20, dim, 'center');
  mono(c, 'GT', 694, 146, 60, gold, 'center', 500);
  mono(c, 'drive mode', 694, 188, 20, dim, 'center');
  mono(c, '612 km', 214, 226, 20, '#a9a291'); mono(c, '21.5 °C', 810, 226, 20, '#a9a291', 'right');
});
export const consoleTexture = (kind) => canvas(512, 880, (c, w, h) => {
  c.fillStyle = '#050506'; c.fillRect(0, 0, w, h);
  const gold = '#e8d5ac', dim = '#77736a';
  if (kind === 'climate') {
    drawWord(c, 'AURELIS', w / 2, 74, 16, gold, 1.8);
    c.font = '200 150px "Manrope Variable", sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('21.5°', w / 2 + 14, 300);
    mono(c, 'cabin', w / 2, 346, 26, dim, 'center');
    for (let i = 0; i < 9; i++) { c.fillStyle = i < 4 ? gold : '#2d2a24'; c.fillRect(76 + i * 41, 420, 28, 6); }
    mono(c, 'fan 4', w / 2, 474, 26, dim, 'center');
    [['Seat heating', 'Low'], ['Seat ventilation', 'Off'], ['Ambient light', 'On'], ['Air quality', 'Good']].forEach(([a, b], i) => { const y = 576 + i * 74; c.strokeStyle = '#26241f'; c.beginPath(); c.moveTo(48, y - 46); c.lineTo(w - 48, y - 46); c.stroke(); mono(c, a, 48, y, 25, '#cfcac0'); mono(c, b, w - 48, y, 25, gold, 'right'); });
  } else {
    c.strokeStyle = '#1d1c1a'; c.lineWidth = 10;
    for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-20, 90 + i * 120); c.bezierCurveTo(160, 20 + i * 128, 330, 190 + i * 104, 540, 60 + i * 124); c.stroke(); c.beginPath(); c.moveTo(20 + i * 86, -10); c.bezierCurveTo(70 + i * 70, 260, -40 + i * 100, 560, 50 + i * 80, 900); c.stroke(); }
    c.strokeStyle = gold; c.lineWidth = 9; c.beginPath(); c.moveTo(250, 640); c.bezierCurveTo(240, 520, 330, 470, 316, 360); c.bezierCurveTo(300, 250, 380, 220, 372, 90); c.stroke();
    drawMonogram(c, 218, 622, 64, '#fff');
    c.fillStyle = '#0b0b0c'; c.fillRect(0, 740, w, 140);
    mono(c, 'Coast road', 40, 796, 32, '#fff'); mono(c, '48 km', 40, 840, 26, dim); mono(c, '14:20', w - 40, 818, 40, gold, 'right');
  }
}, { flipY: true });
