// Exterior views orbit a target: az 0 = nose, 90 = left flank. fit = metres that must stay visible across the frame.
// Cabin views stand at `eye` and look at `at`.
const ext = (az, el, dist, at, fit, fov = 30) => ({ kind: 'orbit', az, el, dist, at, fit, fov });
const cab = (eye, at, fov = 62) => ({ kind: 'cabin', eye, at, fov });
export const VIEWS = {
  hero: ext(33, 3.4, 6.2, [-0.235, 0.62, 0.253], 4.5, 29),
  front: ext(0, 5, 7, [0, 0.62, 0], 3.0),
  frontQuarter: ext(36, 9, 7.6, [0, 0.58, 0.1], 4.9),
  side: ext(90, 4, 8.4, [0, 0.6, 0.16], 5.5),
  rear: ext(180, 7, 7, [0, 0.62, 0], 3.0),
  rearQuarter: ext(143, 9, 7.6, [0, 0.6, 0], 4.9),
  wheels: ext(63, 4, 2.7, [0.86, 0.45, 1.5], 1.25),
  brakes: ext(76, 3, 1.75, [0.9, 0.46, 1.52], 0.8),
  headlights: ext(24, 9, 2.6, [0.42, 0.62, 2.2], 1.25),
  grille: ext(-14, 7, 2.9, [0, 0.45, 2.4], 1.5),
  diffuser: ext(160, 5, 3.0, [0.05, 0.4, -2.0], 1.7),
  spoiler: ext(148, 20, 3.2, [0, 1.02, -1.8], 1.9),
  taillights: ext(196, 9, 3.2, [0, 0.78, -2.0], 2.0),
  top: ext(90, 74, 8.2, [0, 0.4, 0.16], 5.4),
  door: ext(86, 10, 2.55, [0, 0.95, 0.3], 1.3, 42),
  // cabin
  interior: cab([0.38, 1.05, 0.27], [-0.1, 0.66, 1.2], 66),
  driver: cab([0, 1.02, 0.34], [0, 0.78, 1.36], 66),
  dashboard: cab([0.02, 0.98, 0.72], [0, 0.8, 1.5], 56),
  steering: cab([0.14, 0.97, 0.52], [0, 0.73, 1.0], 50),
  console: cab([-0.05, 0.98, 0.5], [-0.33, 0.54, 1.06], 48),
  seats: cab([0.42, 1.0, 1.06], [-0.06, 0.68, -0.05], 60),
};
export const EXTERIOR_PRESETS = [['front', 'Front'], ['frontQuarter', 'Front three-quarter'], ['side', 'Side'], ['rear', 'Rear'], ['rearQuarter', 'Rear three-quarter'], ['wheels', 'Wheels']];
export const CABIN_PRESETS = [['interior', 'Interior'], ['driver', 'Driver’s view']];
