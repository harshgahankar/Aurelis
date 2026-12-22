// flake: how strongly metallic flakes catch the light with the Metallic finish
export const PAINTS = [
  { id: 'obsidian', name: 'Obsidian Black', hex: '#101010', price: 0 },
  { id: 'pearl', name: 'Pearl White', hex: '#F4F1E9', price: 0 },
  { id: 'nardo', name: 'Nardo Grey', hex: '#777A7D', price: 125000 },
  { id: 'racing-green', name: 'British Racing Green', hex: '#103D32', price: 250000 },
  { id: 'rosso', name: 'Rosso Corsa', hex: '#B81420', price: 275000 },
  { id: 'sapphire', name: 'Midnight Sapphire', hex: '#10234A', price: 225000 },
  { id: 'champagne', name: 'Champagne Gold', hex: '#B99A66', price: 350000 },
  { id: 'titanium', name: 'Titanium Silver', hex: '#A5A7AA', price: 150000 },
  { id: 'lavender', name: 'Frozen Lavender', hex: '#8C819D', price: 375000 },
  { id: 'sunset', name: 'Sunset Orange', hex: '#DF5B1C', price: 250000 },
];
export const FINISHES = [
  { id: 'gloss', name: 'Gloss', price: 0, note: 'Deep solid colour under a polished clear coat.', metalness: 0.0, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.02, flake: 0 },
  { id: 'metallic', name: 'Metallic', price: 75000, note: 'Fine aluminium flake that shifts with the light.', metalness: 0.82, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.03, flake: 0.22 },
  { id: 'satin', name: 'Satin', price: 180000, note: 'A soft silk sheen with blurred reflections.', metalness: 0.55, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.42, flake: 0.05 },
  { id: 'matte', name: 'Matte', price: 240000, note: 'Light-absorbing surface that shows pure form.', metalness: 0.2, roughness: 0.68, clearcoat: 0, clearcoatRoughness: 0.6, flake: 0 },
];
