import { VIEWS } from './views.js';
// Homepage camera stops, visited in order as the page scrolls. sx, sy: picture offset on wide screens (right, up), room: share of the width left for the car.
const stop = (view, sx = 0, room = 1, sy = 0) => ({ view, sx, room, sy });
export const STOPS = [
  stop({ ...VIEWS.hero, dist: 6.9 }, 0, 1, 0.055),
  stop({ ...VIEWS.frontQuarter, az: 48, el: 14, fit: 4.6 }, 0.2, 0.56),
  stop({ ...VIEWS.side, az: 84, el: 1.5, fit: 5.3 }, 0, 1, 0.02),
  stop({ ...VIEWS.rearQuarter, az: 128, el: 2.5, fit: 4.7 }),
  stop({ ...VIEWS.wheels, az: 70, el: 2, dist: 2.3 }, 0.2, 0.6),
  stop('door'),
  stop({ ...VIEWS.interior, fov: 66 }, 0.0),
  stop('dashboard', 0.0),
  stop({ ...VIEWS.rearQuarter, az: 206, el: 4, fit: 4.2, at: [0, 0.66, -0.7] }, 0.21, 0.52),
  stop({ ...VIEWS.hero, az: 20, el: 6, fit: 5.1, dist: 7.4, at: [0, 0.7, 0] }, 0, 1, 0.04),
];
