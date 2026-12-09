/** Tunable fictional-game values. All distances use world coordinates. */
export const DEFENSE_CONFIG = {
  unlock: 0.2,
  raidUnlock: 0.25,
  firstDelay: [30, 45],
  restDelay: [150, 210],
  reactionSeconds: 5,
  raidLimitSeconds: 65,
  pirateSpeed: 38,
  pirateRange: 12,
  pirateCadence: 1.5,
  stationRange: 160,
  stationCadence: 1.3,
  stationDamage: 10,
  stationHp: 100,
  breachCap: 90,
  eventLimit: 256,
} as const;
export type DefenseUpgrade =
  'stationDamage' | 'stationCadence' | 'stationRange' | 'stationHull' | 'hull' | 'shield';
export type DefenseLevels = Record<DefenseUpgrade, number>;
export const DEFENSE_KEYS: DefenseUpgrade[] = [
  'stationDamage',
  'stationCadence',
  'stationRange',
  'stationHull',
  'hull',
  'shield',
];
export function freshDefenseLevels(): DefenseLevels {
  return {
    stationDamage: 0,
    stationCadence: 0,
    stationRange: 0,
    stationHull: 0,
    hull: 0,
    shield: 0,
  };
}
export function defenseUpgradeCost(kind: DefenseUpgrade, level: number): number {
  return Math.ceil(
    {
      stationDamage: 8,
      stationCadence: 8,
      stationRange: 8,
      stationHull: 12,
      hull: 12,
      shield: 14,
    }[kind] *
      1.65 ** level,
  );
}
export function defenseTierProgress(level: number): number {
  return [0.2, 0.5, 0.75][level] ?? Infinity;
}
export function harvesterHull(level: number): number {
  return 35 + 30 * level;
}
export function harvesterShield(level: number): number {
  return 60 * level;
}
