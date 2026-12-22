# Assets and licenses

Everything the site loads is stored in this project. Nothing is streamed from another server.

## Third-party assets that ship with the site

| Asset | Used for | Author and source | License |
| --- | --- | --- | --- |
| CarConcept | Starting geometry of the car, in `public/models/aurelis-gt.glb` | © 2024 Darmstadt Graphics Group GmbH, by Eric Chadwick. [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept). Based on "Free Concept Car 004" by Unity Fan (CC0) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Belfast Sunset (Pure Sky) | Sunset sky and reflections, `public/environments/sunset.hdr` | [Poly Haven](https://polyhaven.com/a/belfast_sunset_puresky) | CC0 |
| Leather White | Leather grain | [Poly Haven](https://polyhaven.com/a/leather_white) | CC0 |
| Smoked Walnut Veneer | Walnut trim | [Poly Haven](https://polyhaven.com/a/smoked_walnut_veneer) | CC0 |
| Concrete Wall 008 | Night showroom | [Poly Haven](https://polyhaven.com/a/concrete_wall_008) | CC0 |
| Manrope | Interface type, and `public/fonts/manrope-*.ttf` for the PDF | The Manrope Project Authors, via Fontsource | SIL OFL 1.1 |
| Cormorant Garamond | Headlines, and `public/fonts/cormorant-400.ttf` for the PDF | The Cormorant Project Authors, via Fontsource | SIL OFL 1.1 |
| IBM Plex Mono | Technical figures | IBM Corp., via Fontsource | SIL OFL 1.1 |
| Lucide icons | Interface icons | Lucide contributors | ISC |

### Required attribution

CC BY 4.0 asks for credit, a license link and a note of changes wherever the car is shown publicly. The site footer carries it:

> Car adapted from CarConcept by Darmstadt Graphics Group GmbH, CC BY 4.0.

If you post a reel or screenshots, put the same line in the caption.

### What was changed in the car

`scripts/build-vehicle.mjs` makes every change, so they can be read and repeated:

- Reproportioned to 4,850 mm long, 1,980 mm wide and about 1,310 mm high.
- Original logos and logo textures removed. The body is split into one mesh for each material.
- New parts: 31-blade grille, headlight graphics, full-width light bar, exhausts, diffuser, splitter, side skirts, wing, door lines, badges.
- New cabin parts: dashboard display, two consoles with screens, steering wheel badge, stitching, cushions, harnesses, ambient light strips.
- Original wheels, tires and brakes replaced by the four designs in `src/three/WheelVariants.jsx`.

## Made for this project

- The AURELIS name, monogram and wordmark (`src/assets/brand.js`).
- Wheels, tires, discs and calipers.
- Dark studio, white studio and night showroom lighting.
- Carbon weave, brushed metal, paint flake, tire tread and perforated leather textures (`scripts/build-textures.mjs`).
- Instrument and console screens.
- Every picture in `public/images/`, rendered from the 3D car by `scripts/render-images.mjs`.
- All sounds, synthesised in the browser by `src/utils/sound.js`. There are no audio files.

No game models, manufacturer models or stock photographs are used.
