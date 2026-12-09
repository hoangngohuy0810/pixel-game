import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { DEFENSE_CONFIG, harvesterHull, harvesterShield } from '../src/core/DefenseConfig.ts';
import { defenseEffect, lossSummary } from '../src/ui/DefensePresentation.ts';
import { ONBOARDING_CATALOG } from '../src/core/OnboardingCatalog.ts';
test('defense presentation derives configurable base effects and harvester totals', () => {
  assert.equal(
    defenseEffect('stationDamage', 0),
    DEFENSE_CONFIG.stationDamage.toLocaleString('vi') + ' / phát',
  );
  assert.equal(defenseEffect('hull', 2), harvesterHull(2) + ' HP');
  assert.equal(defenseEffect('shield', 1), harvesterShield(1) + ' giáp');
});
test('loss summary distinguishes actual type losses, dust and pending pipeline; promises no reward', () => {
  const s = new Simulation();
  s.lostCargoByType[3] = 2;
  s.lostDust = 17;
  const text = lossSummary(s);
  assert(text.includes('Heavy: 2'));
  assert(text.includes('Bụi dự trữ đã mất: 17'));
  assert(text.includes('Đang thu gom/vận chuyển: 0'));
  assert(text.includes('Thắng không nhận thưởng'));
});
test('25 prep and50 return content match new actual milestones without changing intro', () => {
  const quarter = ONBOARDING_CATALOG.find((d) => d.id === 'milestone.25')!;
  assert(quarter.copy.includes('{awarded}'));
  assert(quarter.copy.includes(DEFENSE_CONFIG.firstDelay.join('–')));
  assert(quarter.noAwardCopy?.includes('Không có máy mới'));
  const half = ONBOARDING_CATALOG.find((d) => d.id === 'milestone.50')!;
  assert(half.copy.includes('×1,5'));
  assert(!half.copy.includes('×2'));
});
