// The one place that ties model parts to materials. Keys are node names in aurelis-gt.glb.
// To fit another GLB, name its nodes like this or edit the left-hand side (see docs/MODEL_REPLACEMENT.md).
export const MATERIAL_MAP = {
  // body paint
  paint: 'paint', paint_mirror: 'paint',
  // exterior accents and carbon fiber components
  accent: 'accent', roof: 'roof', aero: 'carbon', brightwork: 'brightwork', grille: 'grille', exhaust: 'exhaust', sport: 'sport',
  badge: 'badge', badge_rear: 'badgeRear', black: 'black', mechanical: 'mechanical', plate: 'plate', mirror: 'mirror',
  // glass and lamps
  glass: 'glass', headlight: 'headlight', signal: 'signal', taillight: 'taillight', lightbar: 'taillight',
  // seats
  leather: 'leather', leather_center: 'leatherCenter', leather_pad: 'leatherPlain', pillow: 'leatherPlain', stitching: 'stitching', seat_shell: 'seatShell', harness: 'harness', metal_harness: 'metal',
  // dashboard and cabin
  cabin_leather: 'cabinLeather', dash_pad: 'cabinPad', dash_low: 'cabinPad', cabin_dark: 'cabinDark', carpet: 'carpet', trim: 'trim', metal: 'metal', emblem_wheel: 'controls', badge_wheel: 'cap', controls: 'controls',
  cluster: 'cluster', screen_l: 'screenLeft', screen_r: 'screenRight',
  // ambient lighting
  ambient: 'ambient', ambient_plus: 'ambient',
  // homepage airflow lines, hidden everywhere else
  flow: 'flow',
};
/** Parts that only exist with certain equipment. `b` is the resolved configuration. */
export const VISIBLE_WHEN = {
  aero: (b) => b.packages.includes('aero'),
  sport: (b) => b.packages.includes('performance'),
  ambient_plus: (b) => b.packages.includes('luxury'),
  pillow: (b) => b.seats === 'comfort',
  harness: (b) => b.seats === 'performance',
  metal_harness: (b) => b.seats === 'performance',
};
export const CASTS_SHADOW = new Set(['paint', 'paint_mirror', 'accent', 'roof', 'aero', 'black', 'cabin_dark', 'leather', 'leather_center', 'seat_shell']);
