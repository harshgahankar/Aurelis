import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ENVIRONMENTS } from '../data/environments.js';

const small = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches && Math.min(window.screen.width, window.screen.height) < 820;

/** Everything about how the car is being shown, never what it is made of. */
export const useVehicle = create(persist((set, get) => ({
  ready: false, failed: false, revealed: false, progress: 0,
  quality: small ? 'low' : 'high',
  environment: 'dark', scene: null, // scene: a page's own environment, which wins over the visitor's choice
  headlights: true, autoRotate: false, night: true,
  mode: 'hidden', // story | orbit | cabin | present | showcase | hidden
  view: 'frontQuarter', viewStamp: 0,
  hotspots: true, hotspot: null,
  inset: { right: 0, bottom: 0 }, // px of the canvas covered by interface panels
  paintPreview: null,
  showcase: { on: false, playing: true, sequence: 'auto', portrait: false, branding: true, colors: false, stamp: 0 },
  set: (patch) => set(patch),
  look: (view) => set({ view, viewStamp: get().viewStamp + 1 }),
  present: (patch) => set({ showcase: { ...get().showcase, ...patch } }),
}), {
  name: 'aurelis.preferences',
  partialize: ({ environment, hotspots }) => ({ environment, hotspots }),
  merge: (saved, current) => ({ ...current, environment: ENVIRONMENTS.some((e) => e.id === saved?.environment) ? saved.environment : current.environment, hotspots: typeof saved?.hotspots === 'boolean' ? saved.hotspots : current.hotspots }),
}));
export const environmentOf = (s) => s.scene ?? s.environment;
