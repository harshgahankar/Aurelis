import { VIEWS } from './views.js';
// Every picture is rendered from the configurator's own car by scripts/render-images.mjs.
// size: [width, height] of the file. cfg / env: what the car wears and where it stands. span: place in the 12-column grid.
const shot = (id, title, view, size, cfg, env, span) => ({ id, title, view, size, cfg, env, span });
const S = [1600, 2000], W = [2400, 1350], P = [2400, 1030], Q = [1800, 1800];
export const GALLERY = [
  shot('front-quarter', 'Front three-quarter, Champagne Gold', 'hero', W, { paint: 'champagne', finish: 'metallic' }, 'dark', 'md:col-span-8'),
  shot('front', 'Front view, Obsidian Black', 'front', S, { paint: 'obsidian', finish: 'metallic' }, 'dark', 'md:col-span-4'),
  shot('wheel', 'Performance Y-Spoke in bronze', 'wheels', S, { paint: 'racing-green', finish: 'metallic', wheels: 'y-spoke', wheelFinish: 'bronze', caliper: 'gold' }, 'dark', 'md:col-span-4 md:col-start-2'),
  shot('sunset', 'Sunset, Sunset Orange', 'frontQuarter', W, { paint: 'sunset', finish: 'metallic', wheels: 'multi' }, 'sunset', 'md:col-span-7'),
  shot('side', 'Side profile, Titanium Silver', { ...VIEWS.side, el: 3, dist: 5.5, at: [0, 0.58, 0.16] }, P, { paint: 'titanium', finish: 'metallic', wheels: 'multi' }, 'white', 'md:col-span-12'),
  shot('interior', 'Interior, Cognac Brown', 'interior', W, { leather: 'cognac', stitching: 'white', trim: 'walnut', packages: ['luxury'] }, 'dark', 'md:col-span-7'),
  shot('headlight', 'Matrix LED headlight', 'headlights', Q, { paint: 'sapphire', finish: 'metallic' }, 'dark', 'md:col-span-4 md:col-start-9'),
  shot('dashboard', 'Dashboard in Ivory Cream', 'dashboard', Q, { leather: 'ivory', trim: 'carbon-gloss', ambient: 'warm', packages: ['luxury'] }, 'dark', 'md:col-span-5'),
  shot('night', 'Night showroom, Rosso Corsa', 'frontQuarter', W, { paint: 'rosso', wheels: 'y-spoke', wheelFinish: 'satin-black', packages: ['performance'] }, 'night', 'md:col-span-7'),
  shot('rear', 'Rear view, Nardo Grey', 'rear', S, { paint: 'nardo', finish: 'satin', packages: ['black'] }, 'night', 'md:col-span-4 md:col-start-2'),
  shot('sunset-rear', 'Last light, Champagne Gold', 'rearQuarter', W, { paint: 'champagne', finish: 'metallic' }, 'sunset', 'md:col-span-7'),
  shot('grille', 'Thirty-one blade grille', 'grille', W, { paint: 'pearl' }, 'dark', 'md:col-span-7'),
  shot('seats', 'Performance seats, Bordeaux Red', 'seats', S, { leather: 'bordeaux', stitching: 'gold', seats: 'performance', trim: 'carbon-matte', packages: ['luxury'] }, 'dark', 'md:col-span-4 md:col-start-9'),
  shot('spoiler', 'Carbon wing, Aerodynamic Package', 'spoiler', P, { paint: 'lavender', finish: 'metallic', packages: ['aero'] }, 'dark', 'md:col-span-12'),
];
