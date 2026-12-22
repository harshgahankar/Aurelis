import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { decodeConfig, encodeConfig } from '../utils/configuration.js';

const LIMIT = 40;
// A full browser store throws after the list has changed, so the list is put back before the page hears about it.
const guarded = (set, get) => ({ cars }) => { const before = get().cars; try { set({ cars }); } catch (e) { try { set({ cars: before }); } catch { /* still full; memory is what matters here */ } throw e; } };
export const useGarage = create(persist((write, get) => { const set = guarded(write, get); return {
  cars: [], // { id, name, code, thumb, created }
  save: ({ name, config, thumb }) => {
    const car = { id: crypto.randomUUID(), name: name.trim().slice(0, 48) || 'My AURELIS GT', code: encodeConfig(config), thumb, created: Date.now() };
    set({ cars: [car, ...get().cars].slice(0, LIMIT) });
    return car;
  },
  rename: (id, name) => set({ cars: get().cars.map((c) => (c.id === id ? { ...c, name: name.trim().slice(0, 48) || c.name } : c)) }),
  duplicate: (id) => { const i = get().cars.findIndex((c) => c.id === id), c = get().cars[i]; set({ cars: get().cars.toSpliced(i + 1, 0, { ...c, id: crypto.randomUUID(), name: `${c.name.slice(0, 42)} copy`, created: Date.now() }).slice(0, LIMIT) }); },
  remove: (id) => set({ cars: get().cars.filter((c) => c.id !== id) }),
}; }, {
  name: 'aurelis.garage',
  merge: (saved, current) => ({ ...current, cars: Array.isArray(saved?.cars) ? saved.cars.filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string' && decodeConfig(c.code)) : [] }),
}));
