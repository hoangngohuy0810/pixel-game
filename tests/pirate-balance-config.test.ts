import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFENSE_CONFIG,
  defenseUpgradeCost,
  harvesterHull,
  harvesterShield,
} from '../src/core/DefenseConfig.ts';
import { PirateSystem } from '../src/core/PirateSystem.ts';

test('measured starter defense: shield14 or local range8 are separate affordable choices', () => {
  assert.equal(defenseUpgradeCost('shield', 0), 14);
  assert.equal(defenseUpgradeCost('hull', 0), 12);
  for (const key of ['stationDamage', 'stationCadence', 'stationRange'] as const)
    assert.equal(defenseUpgradeCost(key, 0), 8);
  assert.equal(harvesterHull(0), 35);
  assert.equal(harvesterHull(1), 65);
  assert.equal(harvesterShield(0), 0);
  assert.equal(harvesterShield(1), 60);
  assert.equal(DEFENSE_CONFIG.stationDamage, 10);
});

test('defense payment and progress gates remain real; no free upgrades on insufficient balance', () => {
  const p = new PirateSystem(733);
  assert(
    Object.values(p.levels).every((level) => level === 0),
    'no free starting upgrades',
  );
  assert.equal(p.buyUpgrade('shield', 0.19, 100), null);
  assert.equal(p.buyUpgrade('shield', 0.2, 13), null);
  assert.equal(p.levels.shield, 0);
  assert.equal(p.buyUpgrade('shield', 0.2, 14), 14);
  assert.equal(p.buyUpgrade('shield', 0.49, 100), null);
  assert.equal(p.buyUpgrade('shield', 0.5, 100), 24);
  assert.equal(p.buyUpgrade('shield', 0.75, 100), 39);
  assert.equal(p.buyUpgrade('shield', 1, 10000), null);
  assert.equal(p.levels.shield, 3);
});
