// Each shot drifts from one framing to the next. fit keeps the whole car inside landscape and portrait frames.
const o = (az, el, dist, at, fit, fov = 28) => ({ kind: 'orbit', az, el, dist, at, fit, fov });
const c = (eye, at, fov) => ({ kind: 'cabin', eye, at, fov });
export const SHOTS = [
  { id: 'front', name: 'Front reveal', seconds: 4, from: o(-9, 3, 6.6, [0, 0.62, 0], 2.9), to: o(7, 5, 5.7, [0, 0.6, 0], 2.7), lights: 'reveal' },
  { id: 'orbit', name: 'Slow orbit', seconds: 5.5, from: o(18, 6, 7.4, [0, 0.62, 0.05], 5.0), to: o(66, 9, 7.6, [0, 0.62, 0.05], 5.4) },
  { id: 'headlight', name: 'Headlight close-up', seconds: 2.8, from: o(38, 10, 2.3, [0.5, 0.68, 2.2], 1.0), to: o(17, 5, 1.9, [0.44, 0.68, 2.25], 0.9), lights: 'wake' },
  { id: 'wheel', name: 'Wheel close-up', seconds: 3, from: o(52, 6, 2.5, [0.88, 0.44, 1.5], 1.2), to: o(80, 2, 2.0, [0.9, 0.44, 1.54], 1.0) },
  { id: 'side', name: 'Side profile', seconds: 3.4, from: o(98, 3, 8.2, [0, 0.62, -0.5], 5.6), to: o(84, 4, 8.0, [0, 0.62, 0.5], 5.6) },
  { id: 'interior', name: 'Interior reveal', seconds: 3.6, from: c([0.5, 1.05, -0.12], [-0.05, 0.7, 1.1], 66), to: c([0.12, 1.0, 0.42], [0, 0.76, 1.3], 58) },
  { id: 'rear', name: 'Rear light reveal', seconds: 3.2, from: o(200, 4, 4.6, [0, 0.72, -1.4], 2.4), to: o(170, 7, 5.4, [0, 0.68, -1.0], 2.8), lights: 'wake' },
  { id: 'hero', name: 'Final hero shot', seconds: 4.5, from: o(48, 5, 6.6, [0, 0.62, 0.1], 5.0), to: o(33, 3.5, 7.2, [0, 0.68, 0.1], 5.2) },
];
export const AUTO_SECONDS = SHOTS.reduce((a, s) => a + s.seconds, 0);
