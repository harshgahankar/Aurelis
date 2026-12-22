import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, decodeConfig, encodeConfig, lockedBy, optionOf, priceOf, resolve } from '../src/utils/configuration.js';
import { GROUPS } from '../src/data/options.js';
import { PACKAGES } from '../src/data/packages.js';
import { rupees } from '../src/utils/format.js';

const BASE = 24900000;
const cfg = (o = {}) => ({ ...DEFAULT_CONFIG, paint: 'obsidian', ...o });

test('base car has no option charges', () => {
  assert.equal(priceOf(cfg()).total, BASE);
  assert.equal(rupees(BASE), '₹2,49,00,000');
});
test('each option is charged exactly once and removing it restores the price', () => {
  for (const g of GROUPS) for (const o of g.options) {
    const base = cfg({ [g.key]: g.options.find((x) => x.price === 0).id });
    assert.equal(priceOf({ ...base, [g.key]: o.id }).total, BASE + o.price, `${g.key}/${o.id}`);
  }
  assert.equal(priceOf(cfg({ packages: ['aero'] })).total, BASE + 850000);
  assert.equal(priceOf(cfg({ packages: [] })).total, BASE);
});
test('total always equals base plus the listed lines', () => {
  const p = priceOf(cfg({ paint: 'rosso', finish: 'matte', wheels: 'carbon', leather: 'cognac', packages: PACKAGES.map((x) => x.id) }));
  assert.equal(p.total, p.base + p.lines.reduce((a, l) => a + l.price, 0));
});
test('luxury package covers leather, stitching and ambient light', () => {
  const p = priceOf(cfg({ leather: 'bordeaux', stitching: 'gold', ambient: 'ice', packages: ['luxury'] }));
  assert.equal(p.total, BASE + 600000);
  assert.equal(p.lines.find((l) => l.key === 'leather').includedBy, 'Luxury Interior Package');
});
test('performance package fits Y-Spoke wheels free and credits them against Carbon Edition', () => {
  assert.equal(resolve(cfg({ packages: ['performance'] })).wheels, 'y-spoke');
  assert.equal(priceOf(cfg({ packages: ['performance'] })).total, BASE + 1200000);
  assert.equal(priceOf(cfg({ wheels: 'carbon', packages: ['performance'] })).total, BASE + 1200000 + 225000);
});
test('black edition fixes the wheel finish, and the original choice returns when it is removed', () => {
  const c = cfg({ wheelFinish: 'gold', packages: ['black'] });
  assert.equal(resolve(c).wheelFinish, 'satin-black');
  assert.equal(priceOf(c).total, BASE + 450000);
  assert.equal(lockedBy(c, 'wheelFinish', 'gold').id, 'black');
  assert.equal(priceOf({ ...c, packages: [] }).total, BASE + 90000);
});
test('share codes round-trip for every option', () => {
  for (const g of GROUPS) for (const o of g.options) for (const packages of [[], ['aero', 'performance']]) {
    const c = cfg({ [g.key]: o.id, packages });
    assert.deepEqual(decodeConfig(encodeConfig(c)), c);
  }
});
test('tampered or malformed share codes are rejected', () => {
  const good = encodeConfig(cfg());
  for (const bad of [null, undefined, '', 'x', good + '0', good.slice(1), good.toUpperCase() + '!', `2${good.slice(1)}`, `1z${good.slice(2)}`, '<script>']) assert.equal(decodeConfig(bad), null, String(bad));
  assert.ok(optionOf('paint', 'rosso'));
});
