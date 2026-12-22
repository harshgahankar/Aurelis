// lamps: [x, y, z, width, height, intensity, colour] soft boxes facing the car; they exist only in reflections and lighting.
// dome: ambient colour seen by the paint. sky: [zenith, horizon, ground] drawn behind the car.
export const ENVIRONMENTS = [
  {
    id: 'dark', name: 'Dark Studio', ink: 'light',
    sky: ['#020202', '#0d0e10', '#040404'], dome: '#050506', exposure: 1.0,
    floor: { color: '#070708', roughness: 0.75, mirror: 0.2, blur: 1.15, radius: 15, fade: 0.08, grain: 0.1 },
    key: { color: '#fff3e2', intensity: 0.55, position: [3.5, 7, 3] }, shade: 0.96, sun: 0.5,
    lamps: [
      [-1.35, 4.6, 0, 0.42, 10, 13, '#fff6ea'], [1.35, 4.6, 0, 0.42, 10, 13, '#fff6ea'],
      [7.5, 1.7, 0.5, 9, 0.7, 4.2, '#ffe9cf'], [-7.5, 1.7, -0.5, 9, 0.7, 4.6, '#dfe9ff'],
      [0, 2.6, -8, 6, 0.9, 7, '#e6eeff'], [2.5, 2.2, 8.5, 4, 0.8, 2.2, '#fff1de'],
    ],
  },
  {
    id: 'white', name: 'White Studio', ink: 'dark',
    sky: ['#f1f1ef', '#e4e4e2', '#d3d3d1'], dome: '#85888b', exposure: 0.95,
    floor: { color: '#d5d5d3', roughness: 0.8, mirror: 0.07, blur: 1.5, radius: 13, fade: 0.25, grain: 0 },
    key: { color: '#ffffff', intensity: 1.1, position: [2.5, 8, 2.5] }, shade: 0.8, sun: 0.35,
    lamps: [
      [0, 5.2, 0, 5.5, 11, 3.4, '#ffffff'], [8, 2.4, 0, 9, 1.8, 2.4, '#ffffff'], [-8, 2.4, 0, 9, 1.8, 2.4, '#ffffff'],
      [7.6, 0.55, 0, 12, 0.7, 0.02, '#000000'], [-7.6, 0.55, 0, 12, 0.7, 0.02, '#000000'], [0, 0.55, 8, 12, 0.7, 0.02, '#000000'], [0, 0.55, -8, 12, 0.7, 0.02, '#000000'],
    ],
  },
  {
    id: 'sunset', name: 'Sunset', ink: 'light', hdri: true,
    sky: ['#3d4260', '#d79a68', '#3b3230'], dome: '#000000', exposure: 0.95,
    floor: { color: '#2a2523', roughness: 0.65, mirror: 0.24, blur: 1.1, radius: 28, fade: 0.3, grain: 0.55 },
    key: { color: '#ffb877', intensity: 3.2, position: [-6.5, 1.9, -4.2] }, shade: 0.92, sun: 0.9,
    lamps: [[-9, 1.2, -5.8, 6, 1.3, 14, '#ff9d52'], [7, 3.2, 6, 6, 1.6, 1.6, '#ffd2a8'], [5, 1.0, -7, 6, 0.7, 2.2, '#ff8f5a']],
  },
  {
    id: 'night', name: 'Night Showroom', ink: 'light', hall: true,
    sky: ['#050506', '#0a0b0d', '#050505'], dome: '#12151b', exposure: 1.15,
    floor: { color: '#26282b', roughness: 0.6, mirror: 0.26, blur: 1.1, radius: 24, fade: 0.7, grain: 1 },
    key: { color: '#cfe0ff', intensity: 0.5, position: [-2, 6, -3] }, shade: 0.96, sun: 0.4,
    lamps: [
      [0, 4.1, -4.8, 12, 0.16, 11, '#dce8ff'], [0, 4.1, -1.6, 12, 0.16, 11, '#dce8ff'], [0, 4.1, 1.6, 12, 0.16, 11, '#dce8ff'], [0, 4.1, 4.8, 12, 0.16, 11, '#dce8ff'],
      [-9, 0.5, 0, 14, 0.25, 6, '#ffb469'], [9, 2, 0, 9, 1.2, 0.5, '#9fb6d8'],
    ],
  },
];
