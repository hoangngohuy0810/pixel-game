import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/core/Simulation.ts';
import { snapshot, restore } from '../src/core/SaveManager.ts';
import { OnboardingState } from '../src/core/OnboardingState.ts';
import {
  ONBOARDING_CATALOG,
  definitionKey,
  type OnboardingDefinition,
} from '../src/core/OnboardingCatalog.ts';
import { Harvester } from '../src/entities/Harvester.ts';

test('intro, queued discoveries and explicit acknowledgement survive save reload', () => {
  const s = new Simulation(68142);
  s.onboarding.event('mine', 3);
  s.onboarding.event('mine', 3);
  s.onboarding.event('mine', 4);
  assert.deepEqual(
    s.onboarding.pending.map((c) => c.id),
    ['intro@1', 'mineral.heavy@1', 'mineral.zero@1'],
  );
  let copy = restore(JSON.stringify(snapshot(s)))!;
  assert(copy);
  assert.deepEqual(copy.onboarding.snapshot(), s.onboarding.snapshot());
  copy.onboarding.acknowledge();
  copy = restore(JSON.stringify(snapshot(copy)))!;
  assert.equal(copy.onboarding.pending[0].id, 'mineral.heavy@1');
  assert(copy.onboarding.acknowledged.includes('intro@1'));
});
test('legacy save skips intro and previously mined rare kinds, not new discoveries', () => {
  const s = new Simulation(68142);
  const i = s.grid.type.findIndex((t) => t === 4);
  s.hitTile(i, 999);
  const data = snapshot(s) as Partial<ReturnType<typeof snapshot>>;
  delete data.onboarding;
  const loaded = restore(JSON.stringify(data))!;
  assert(loaded);
  assert.equal(loaded.onboarding.pending.length, 0);
  loaded.onboarding.event('mine', 4);
  assert.equal(loaded.onboarding.pending.length, 0);
  loaded.onboarding.event('mine', 3);
  assert.equal(loaded.onboarding.pending[0].id, 'mineral.heavy@1');
});
test('all actual 25/50/75/100 events queue once, with exact actual fleet award', () => {
  const s = new Simulation(68142);
  s.onboarding.acknowledge();
  s.onEvent = (name, value) => s.onboarding.event(name, value);
  s.grid.remaining = 0;
  s.checkMilestones();
  s.update(1 / 60);
  assert.deepEqual(
    s.onboarding.pending.map((c) => c.id),
    ['milestone.25@1', 'milestone.50@1', 'milestone.75@1', 'milestone.100@1'],
  );
  assert.equal(s.onboarding.pending[0].awarded, 1);
  assert.equal(s.harvesters.length, 2);
  assert.equal(s.returnMultiplier, 1.5);
  assert.equal(s.superResonance, true);
  s.checkMilestones();
  assert.equal(s.onboarding.pending.length, 4);
  const full = new Simulation();
  full.harvesters.push(new Harvester(1, 0, 0));
  full.onEvent = (name, value) => full.onboarding.event(name, value);
  full.grid.remaining = 0;
  full.checkMilestones();
  assert.equal(full.onboarding.pending.find((c) => c.id === 'milestone.25@1')?.awarded, 0);
});
test('catalog supports future event content and deliberate revision without dialog edits', () => {
  const state = new OnboardingState();
  state.acknowledge();
  const future: OnboardingDefinition = {
    id: 'feature.future',
    event: 'future-award',
    value: 7,
    illustration: 'complete',
    title: 'Future',
    copy: 'Verified future content',
  };
  state.event('future-award', 6, [...ONBOARDING_CATALOG, future]);
  assert.equal(state.pending.length, 0);
  state.event('future-award', 7, [...ONBOARDING_CATALOG, future]);
  assert.equal(state.pending[0].id, definitionKey(future));
  state.acknowledge();
  state.event('future-award', 7, [future]);
  assert.equal(state.pending.length, 0);
  state.event('future-award', 7, [{ ...future, revision: 2 }]);
  assert.equal(state.pending[0].id, 'feature.future@2');
});
test('malformed duplicate queue is rejected and future unknown IDs remain lossless', () => {
  const state = new OnboardingState();
  assert(!state.restore({ acknowledged: ['intro@1'], pending: [{ id: 'intro@1' }] }));
  assert(state.restore({ acknowledged: [], pending: [{ id: 'future.unknown@1' }] }));
  assert.equal(state.snapshot().pending[0].id, 'future.unknown@1');
});

test('real mined quarter reward and pending card reload exactly once; legacy does not replay it', () => {
  const s = new Simulation(68142);
  s.onboarding.acknowledge();
  s.onEvent = (name, value) => s.onboarding.event(name, value);
  for (let i = 0; i < s.grid.type.length && s.grid.progress < 0.25; i++) {
    if (s.grid.type[i]) s.hitTile(i, 999);
    s.checkMilestones();
  }
  assert.equal(s.harvesters.length, 2);
  const loaded = restore(JSON.stringify(snapshot(s)))!;
  assert(loaded);
  assert.equal(loaded.onboarding.pending.filter((card) => card.id === 'milestone.25@1').length, 1);
  assert.equal(loaded.onboarding.pending.find((card) => card.id === 'milestone.25@1')?.awarded, 1);
  loaded.onboarding.acknowledge('milestone.25@1');
  loaded.onEvent = (name, value) => loaded.onboarding.event(name, value);
  loaded.checkMilestones();
  assert.equal(loaded.harvesters.length, 2);
  assert(!loaded.onboarding.pending.some((card) => card.id === 'milestone.25@1'));
  const legacy = snapshot(s) as Partial<ReturnType<typeof snapshot>>;
  delete legacy.onboarding;
  const migrated = restore(JSON.stringify(legacy))!;
  assert(migrated);
  assert(migrated.onboarding.acknowledged.includes('milestone.25@1'));
  assert.equal(migrated.onboarding.pending.length, 0);
});

test('damaged optional onboarding metadata never discards valid game progress', () => {
  const s = new Simulation(68142);
  s.dust = 73;
  const data = snapshot(s);
  data.onboarding.pending.push({ id: 'invalid' });
  const loaded = restore(JSON.stringify(data))!;
  assert(loaded);
  assert.equal(loaded.dust, 73);
  assert.equal(loaded.seed, s.seed);
});
