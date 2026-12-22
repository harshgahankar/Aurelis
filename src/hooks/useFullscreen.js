import { useSyncExternalStore } from 'react';

const subscribe = (f) => { document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); };
export const canFullscreen = () => !!document.fullscreenEnabled;
export const toggleFullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
export const useFullscreen = () => useSyncExternalStore(subscribe, () => !!document.fullscreenElement);
