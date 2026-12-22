import { GROUPS } from '../data/options.js';
import { PACKAGES } from '../data/packages.js';
import { VEHICLE } from '../data/vehicles.js';

export const DEFAULT_CONFIG = Object.freeze({ ...Object.fromEntries(GROUPS.map((g) => [g.key, g.initial])), packages: [] });

const groupOf = (key) => GROUPS.find((g) => g.key === key);
export const optionOf = (key, id) => groupOf(key).options.find((o) => o.id === id);
export const selectedPackages = (config) => PACKAGES.filter((p) => config.packages.includes(p.id));

/** The package that rules out this option, if any. */
export const lockedBy = (config, key, id) => selectedPackages(config).find((p) => p.forces?.[key] && !p.forces[key].allow.includes(id));

/** What the car is actually built with: the customer's choices after packages fit their parts. */
export function resolve(config) {
  const built = { ...config };
  for (const p of selectedPackages(config)) for (const [key, { value, allow }] of Object.entries(p.forces ?? {})) if (!allow.includes(built[key])) built[key] = value;
  return built;
}

/** Itemised price. Each option is charged once; parts a package already pays for cost nothing extra. */
export function priceOf(config) {
  const built = resolve(config);
  const packages = selectedPackages(config);
  const lines = GROUPS.map(({ key, label, section }) => {
    const option = optionOf(key, built[key]);
    const cover = packages.find((p) => p.covers?.includes(key));
    const credit = packages.find((p) => p.credits?.[key]);
    const price = cover ? 0 : Math.max(0, option.price - (credit?.credits[key] ?? 0));
    const by = price < option.price ? (cover ?? credit) : null;
    return { key, section, label, value: key === 'wheels' ? `${option.name}, ${option.size}-inch` : option.name, price, includedBy: by?.name ?? null };
  });
  for (const p of packages) lines.push({ key: p.id, section: 'Packages', label: 'Package', value: p.name, price: p.price, includedBy: null });
  const options = lines.reduce((sum, l) => sum + l.price, 0);
  return { base: VEHICLE.basePrice, lines, options, total: VEHICLE.basePrice + options };
}

/* Share codes: "1" + one base-36 digit per group + package bitmask + check digit. */
const check = (s) => ([...s].reduce((a, c, i) => (a + c.charCodeAt(0) * (i + 3)) % 36, 0)).toString(36);
export function encodeConfig(config) {
  const body = `1${GROUPS.map((g) => g.options.findIndex((o) => o.id === config[g.key]).toString(36)).join('')}${PACKAGES.reduce((m, p, i) => m | (config.packages.includes(p.id) ? 1 << i : 0), 0).toString(36)}`;
  return body + check(body);
}
/** Returns a configuration, or null when the code is not one we produced. */
export function decodeConfig(code) {
  if (typeof code !== 'string' || !new RegExp(`^1[0-9a-z]{${GROUPS.length + 2}}$`).test(code) || check(code.slice(0, -1)) !== code.at(-1)) return null;
  const config = { packages: [] };
  for (const [i, g] of GROUPS.entries()) {
    const option = g.options[parseInt(code[i + 1], 36)];
    if (!option) return null;
    config[g.key] = option.id;
  }
  const mask = parseInt(code[GROUPS.length + 1], 36);
  if (mask >= 1 << PACKAGES.length) return null;
  config.packages = PACKAGES.filter((_, i) => mask & (1 << i)).map((p) => p.id);
  return config;
}
export const referenceOf = (config) => `AUR-${encodeConfig(config).slice(1).toUpperCase().replace(/(.{4})(?=.)/g, '$1-')}`;
export const shareUrl = (config) => `${window.location.origin}/summary?c=${encodeConfig(config)}`;
