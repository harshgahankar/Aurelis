import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_CONFIG, decodeConfig, encodeConfig, resolve } from '../utils/configuration.js';

const next = (config) => ({ config, built: resolve(config) }); // above the store: restoring a saved car needs it at once
// Persisted as a share code, so anything read back is validated the same way as a shared link.
export const useConfiguration = create(persist((set) => ({
  config: DEFAULT_CONFIG,
  built: resolve(DEFAULT_CONFIG),
  choose: (key, id) => set((s) => next({ ...s.config, [key]: id })),
  togglePackage: (id) => set((s) => next({ ...s.config, packages: s.config.packages.includes(id) ? s.config.packages.filter((p) => p !== id) : [...s.config.packages, id] })),
  load: (config) => set(next(config)),
  reset: () => set(next(DEFAULT_CONFIG)),
}), {
  name: 'aurelis.configuration',
  partialize: (s) => ({ code: encodeConfig(s.config) }),
  merge: (saved, current) => { const config = decodeConfig(saved?.code); return config ? { ...current, ...next(config) } : current; },
}));
