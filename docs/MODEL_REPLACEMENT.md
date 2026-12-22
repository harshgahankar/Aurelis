# Replacing the car

The site expects one GLB at `public/models/aurelis-gt.glb`. Any car can take its place if its parts are separated and named.

## 1. Prepare the file

- **Units and axes**: metres, Y up. The nose points to +Z and the car's left side to +X. The tires touch Y = 0, and the car is centred on X = 0.
- **Size**: about 4.85 m long. Cameras and floor shadows are set for that size.
- **Budget**: up to about 250,000 triangles and 5 MB with Meshopt compression.
- **No wheels in the file**: tires, rims, discs and calipers are drawn by `src/three/WheelVariants.jsx`.
- Check the license allows your use, and record it in `ASSETS.md`.

## 2. Name the parts

One node for each material group. The left side of `MATERIAL_MAP` in [src/three/materialMap.js](../src/three/materialMap.js) lists every name, and the right side is the material it gets. Rename your nodes to match, or edit the left side to match your file.

These groups are needed for the options to work:

| Option | Nodes |
| --- | --- |
| Exterior paint and finish | `paint`, `paint_mirror` |
| Black Edition | `brightwork`, `grille`, `accent`, `badge` |
| Glass | `glass` |
| Lights | `headlight`, `taillight`, `lightbar` |
| Seat leather | `leather`, `leather_center`, `leather_pad` |
| Stitching | `stitching` |
| Seat style | `pillow` (Comfort), `harness` and `seat_shell` (Performance) |
| Ambient lighting | `ambient`, `ambient_plus` (Luxury package) |
| Interior trim | `trim` |
| Aerodynamic Package | `aero` |
| Performance Package | `sport` |

A node missing from your file is skipped and its option has no visible effect. A node missing from the map keeps no AURELIS material, so check the list in both directions.

`VISIBLE_WHEN` in the same file decides which parts appear with which equipment.

**UVs**: leather, carbon and trim use tiling textures, so those parts need UVs. Seats in the current model use one 0 to 1 layout. If the grain looks too large or small, change the repeat numbers in `src/three/VehicleMaterials.jsx`.

## 3. Compress it

```powershell
npx @gltf-transform/cli meshopt your-car.glb public/models/aurelis-gt.glb
```

## 4. Line everything up

| What | Where |
| --- | --- |
| Wheel centres | `CORNERS` in `src/three/WheelVariants.jsx` |
| Tire radius | `TYRE_RADIUS` in the same file |
| Camera views | `src/data/views.js` |
| Homepage camera stops | `src/data/story.js` |
| Showcase film | `src/data/showcase.js` |
| Hotspot positions | `src/data/hotspots.js` |
| Cabin and headlight lamps | `src/three/lamps.js`, `src/three/VehicleLights.jsx` |
| Quoted dimensions | `src/data/specifications.js` |

## 5. Renew the pictures and check

With `npm run dev` running:

```powershell
node scripts/render-images.mjs
```

```powershell
npm run check
```

`check` confirms that each option changes only its own materials, and that every wheel stands on the floor.
