// covers: option groups the package already pays for.
// forces: selections the package fits; `allow` lists choices that may stay.
export const PACKAGES = [
  {
    id: 'aero', name: 'Aerodynamic Package', price: 850000, view: 'rearQuarter',
    note: 'Carbon surfaces that add grip without adding drag.',
    features: ['Carbon front splitter', 'Rear spoiler', 'Carbon side skirts', 'Performance diffuser'],
  },
  {
    id: 'black', name: 'Black Edition', price: 450000, view: 'frontQuarter',
    note: 'Every bright surface turned to gloss black.',
    features: ['Black exterior accents', 'Darkened trim', 'Black wheel finish'],
    forces: { wheelFinish: { value: 'satin-black', allow: ['satin-black'] } },
  },
  {
    id: 'luxury', name: 'Luxury Interior Package', price: 600000, view: 'interior',
    note: 'Any leather, any stitch colour and a starlit headliner.',
    features: ['Premium leather, any colour', 'Contrast stitching, any colour', 'Enhanced ambient lighting with starlight headliner'],
    covers: ['leather', 'stitching', 'ambient'],
    forces: { stitching: { value: 'white', allow: ['white', 'red', 'gold', 'blue'] } },
  },
  {
    id: 'performance', name: 'Performance Package', price: 1200000, view: 'wheels',
    note: 'Carbon ceramic braking and forged Y-Spoke wheels.',
    features: ['Carbon ceramic brakes, any caliper colour', 'Performance Y-Spoke wheels', 'Sport detailing in the caliper colour'],
    covers: ['caliper'],
    credits: { wheels: 475000 },
    forces: { wheels: { value: 'y-spoke', allow: ['y-spoke', 'carbon'] } },
  },
];
