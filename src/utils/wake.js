import { invalidate } from '@react-three/fiber';
// The canvas renders on demand. Call wake() when something starts moving.
let until = 0;
export const wake = (ms = 1400) => { until = Math.max(until, performance.now() + ms); invalidate(); };
export const awake = () => performance.now() < until;
