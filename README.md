# AURELIS

A luxury automotive site with a real-time 3D configurator for one fictional car, the AURELIS GT. React, Vite and Three.js. No backend: everything a visitor saves stays in their browser.

## Run it

Needs Node.js 22.12 or newer.

```powershell
npm install
npm run dev
```

Open http://localhost:5178.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 5178 |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serves the production build |
| `npm test` | Unit tests for pricing, packages and share links |
| `npm run check` | Drives the site in your installed Chrome and checks pages, materials, cameras, saving, sharing and downloads. Needs `npm run dev` in another window. Takes about four minutes |

## Pages

| Route | Page |
| --- | --- |
| `/` | Homepage: hero and scroll-driven story around the live car |
| `/configurator` | 3D configurator |
| `/interior` | First-person cabin |
| `/specifications` | Figures, power curve and line drawings |
| `/gallery` | Fourteen renders of the same 3D car |
| `/garage` | Saved cars: rename, duplicate, compare, delete |
| `/summary` | Final car, price list, PDF, share link and wallpaper |

**Showcase mode** plays a 30-second film of the configured car for screen recording. Press `S` or the camera icon in the configurator.

| Key | Action |
| --- | --- |
| `Space` | Start or pause |
| `R` | Restart |
| `P` | Save the current frame as a 3840 × 2160 PNG (2160 × 3840 in portrait) |
| `B` | Branding on or off |
| `Esc` | Exit |

The control bar also has the eight camera sequences, automatic paint changes and the 9:16 portrait frame. It hides itself while the film plays.

## Where things are

```
src/
  data/          Every option, price, figure, camera view and environment
  utils/         configuration.js: package rules, prices and share codes
  store/         configurationStore, garageStore, vehicleStore (Zustand)
  three/         The car, materials, lights, floor, cameras, showcase film
  configurator/  Option panels and the phone bottom sheet
  pages/         One file per route
  components/    Header, footer, loader, dialogs, showcase controls
scripts/         Build the model, textures, fonts and stills; end-to-end checks
public/          Model, environment, textures, renders, PDF fonts
```

Common changes:

- **A price or an option**: edit the files in `src/data/`. Panel, summary, garage and PDF all read from there. Add new options at the end of a list, because share links store positions.
- **A different car**: see [docs/MODEL_REPLACEMENT.md](docs/MODEL_REPLACEMENT.md).
- **New stills after changing the car**: run `npm run dev`, then `node scripts/render-images.mjs`.
- **Rebuild the model, textures or PDF fonts**: `node scripts/build-vehicle.mjs`, `node scripts/build-textures.mjs`, `node scripts/build-fonts.mjs`. The first two download their sources once into `.cache-src/`.

## Put it online

`npm run build` makes a static site in `dist/`. Upload that folder to any static host at the root of a domain.

Routes are handled in the browser, so the host must answer unknown paths with `index.html`. Without this, reloading `/configurator` or opening a shared link gives a 404.

- **Netlify**: add a file `public/_redirects` containing `/* /index.html 200`.
- **Vercel**: add `vercel.json` containing `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`.
- **Nginx**: `try_files $uri /index.html;` inside `location /`.

Turn on gzip or Brotli for `.glb` files if your host allows it: the car drops from 1.8 MB to 1.2 MB. Files in `/assets/` have unique names, so they can be cached for a year.

The car model is licensed CC BY 4.0. Keep the credit in the footer, or put it somewhere equally visible. See [ASSETS.md](ASSETS.md).

## Known limits

- **Wheelbase**: the site quotes 2,850 mm, as briefed. The 3D model's axles are 3,108 mm apart, because the source car's wheel arches are part of its body. Length, height and width without mirrors match the quoted figures to within about 20 mm.
- **Sound is synthesised**, not recorded. The engine is an approximation built from oscillators.
- **Figures and prices are fictional.** Aurelis is not a real manufacturer.
- **Saved cars live in one browser.** Clearing site data removes them. A share link is the way to move a car to another device.
- **Graphics**: the car needs WebGL 2. Without it, visitors see a still picture and can still choose options and see prices.
