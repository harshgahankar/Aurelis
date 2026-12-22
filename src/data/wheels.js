// size: rim diameter in inches, drives rim radius and tyre profile
export const WHEELS = [
  { id: 'aero', name: 'Aero Forged', size: 20, price: 0, note: 'Closed blades that calm the air around the wheel.' },
  { id: 'multi', name: 'Sport Multi-Spoke', size: 21, price: 350000, note: 'Twenty fine spokes in ten forged pairs.' },
  { id: 'y-spoke', name: 'Performance Y-Spoke', size: 21, price: 475000, note: 'Seven split spokes, machined for stiffness.' },
  { id: 'carbon', name: 'Carbon Edition', size: 22, price: 700000, note: 'Carbon fibre barrel and blades on a forged centre.' },
];
export const WHEEL_FINISHES = [
  { id: 'satin-black', name: 'Satin Black', hex: '#131313', metalness: 0.6, roughness: 0.42, price: 0 },
  { id: 'silver', name: 'Polished Silver', hex: '#D4D6D8', metalness: 1, roughness: 0.16, price: 0 },
  { id: 'bronze', name: 'Bronze', hex: '#7A5632', metalness: 1, roughness: 0.32, price: 60000 },
  { id: 'graphite', name: 'Graphite', hex: '#4A4C50', metalness: 1, roughness: 0.3, price: 40000 },
  { id: 'gold', name: 'Champagne Gold', hex: '#C6A66B', metalness: 1, roughness: 0.25, price: 90000 },
];
export const CALIPERS = [
  { id: 'red', name: 'Racing Red', hex: '#B40F16', price: 0 },
  { id: 'yellow', name: 'Performance Yellow', hex: '#E5B400', price: 45000 },
  { id: 'blue', name: 'Electric Blue', hex: '#0F55D6', price: 45000 },
  { id: 'black', name: 'Gloss Black', hex: '#0C0C0C', price: 35000 },
  { id: 'gold', name: 'Champagne Gold', hex: '#C6A66B', price: 75000 },
];
