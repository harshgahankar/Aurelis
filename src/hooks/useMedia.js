import { useSyncExternalStore } from 'react';

export const useMedia = (query) => useSyncExternalStore((f) => { const m = window.matchMedia(query); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => window.matchMedia(query).matches);
/** Room for a side panel: desktops, and phones held sideways. */
export const useSidePanel = () => useMedia('(min-width: 1024px), (orientation: landscape) and (max-height: 540px)');
