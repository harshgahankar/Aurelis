import { create } from 'zustand';

// Every sound is synthesised here, so there are no audio files to license or download.
let ctx, out, room;
const noise = (seconds, brown = false) => {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; d[i] = brown ? (last = (last + 0.02 * w) / 1.02) * 3.4 : w; }
  const s = ctx.createBufferSource(); s.buffer = b; return s;
};
const node = (type, set, ...to) => { const n = ctx[`create${type}`](); for (const [k, v] of Object.entries(set)) n[k] instanceof AudioParam ? (n[k].value = v) : (n[k] = v); to.reduce((a, b) => (a.connect(b), b), n); return n; };

/** Low, even air of a large room. */
function ambience() {
  const gain = node('Gain', { gain: 0 }, out), air = noise(6, true); air.loop = true;
  air.connect(node('BiquadFilter', { type: 'lowpass', frequency: 260 }, gain)); air.start();
  const hums = [55, 82.5].map((f, i) => { const o = node('Oscillator', { frequency: f }, node('Gain', { gain: i ? 0.05 : 0.09 }, gain)); o.start(); return o; });
  gain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 2.5);
  return () => { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(0, ctx.currentTime, 0.15); [air, ...hums].forEach((s) => s.stop(ctx.currentTime + 1)); };
}
/** V8 firing pulses through an exhaust-like filter. curve: [seconds, rpm, loudness]. */
function engine(curve, starter = 0) {
  const t = ctx.currentTime + 0.02, end = t + starter + curve.at(-1)[0];
  const gain = node('Gain', { gain: 0.0001 }, node('DynamicsCompressor', {}, out)), pipe = node('BiquadFilter', { type: 'lowpass', frequency: 420, Q: 1.4 }, node('BiquadFilter', { type: 'peaking', frequency: 110, gain: 7, Q: 1 }, gain));
  const shape = new Float32Array(1024).map((_, i) => Math.tanh((i / 512 - 1) * 2.6)), drive = node('WaveShaper', { curve: shape }, pipe);
  const voices = [[1, 0.5], [0.5, 0.42], [0.25, 0.2], [1.5, 0.16], [2, 0.12]].map(([m, g]) => { const o = node('Oscillator', { type: 'sawtooth' }, node('Gain', { gain: g }, drive)); return [o, m]; });
  const grit = noise(end - t + 0.2); grit.connect(node('BiquadFilter', { type: 'bandpass', frequency: 320, Q: 0.7 }, node('Gain', { gain: 0.1 }, drive)));
  if (starter) { const w = node('Oscillator', { type: 'sawtooth', frequency: 160 }, node('BiquadFilter', { type: 'bandpass', frequency: 900, Q: 2 }, node('Gain', { gain: 0.05 }, out))); w.frequency.linearRampToValueAtTime(230, t + starter); w.start(t); w.stop(t + starter); }
  curve.forEach(([s, rpm, loud], i) => {
    const at = t + starter + s, f = rpm / 15; // four firings per turn
    for (const [o, m] of voices) i ? o.frequency.exponentialRampToValueAtTime(f * m, at) : o.frequency.setValueAtTime(f * m, at);
    i ? pipe.frequency.exponentialRampToValueAtTime(240 + rpm * 0.2, at) : pipe.frequency.setValueAtTime(240 + rpm * 0.2, at);
    i ? gain.gain.linearRampToValueAtTime(loud * 0.2, at) : gain.gain.setValueAtTime(0.0001, at);
  });
  for (const s of [...voices.map((v) => v[0]), grit]) { s.start(t + starter); s.stop(end + 0.05); }
}
const SOUNDS = {
  start: () => engine([[0, 500, 0], [0.12, 1500, 1], [0.4, 3100, 1], [1.2, 1100, 0.7], [2.6, 850, 0.5], [4.4, 820, 0]], 0.65),
  rev: () => engine([[0, 900, 0], [0.12, 1000, 0.5], [0.85, 6200, 1], [1.05, 5900, 0.8], [2.1, 1500, 0.5], [3.4, 850, 0]]),
  select: () => { const t = ctx.currentTime, g = node('Gain', { gain: 0.05 }, out); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); const o = node('Oscillator', { type: 'triangle', frequency: 1250 }, g); o.frequency.exponentialRampToValueAtTime(620, t + 0.05); o.start(t); o.stop(t + 0.08); },
};
export const useSound = create((set, get) => ({
  on: false, // always starts muted: browsers and visitors both expect it
  toggle: async () => {
    if (get().on) { set({ on: false }); room?.(); room = null; out.gain.setTargetAtTime(0, ctx.currentTime, 0.12); return; }
    if (!ctx) { ctx = new AudioContext(); out = node('Gain', { gain: 0 }, ctx.destination); }
    await ctx.resume(); set({ on: true });
    out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(0.7, ctx.currentTime, 0.05); room = ambience(); SOUNDS.start();
  },
}));
export const play = (name) => { if (useSound.getState().on) SOUNDS[name](); };
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ctx && useSound.getState().on) document.hidden ? ctx.suspend() : ctx.resume(); });
