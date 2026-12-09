import {
  ONBOARDING_CATALOG,
  definitionKey,
  type OnboardingDefinition,
} from './OnboardingCatalog.ts';
export type OnboardingCard = { id: string; awarded?: number };
export class OnboardingState {
  acknowledged: string[] = [];
  pending: OnboardingCard[] = [{ id: 'intro@1' }];
  enqueue(id: string, awarded?: number): boolean {
    if (this.acknowledged.includes(id) || this.pending.some((card) => card.id === id)) return false;
    this.pending.push(awarded === undefined ? { id } : { id, awarded });
    return true;
  }
  event(
    name: string,
    value: number,
    catalog: readonly OnboardingDefinition[] = ONBOARDING_CATALOG,
  ): void {
    for (const definition of catalog)
      if (
        definition.event === name &&
        (definition.value === undefined || definition.value === value)
      )
        this.enqueue(definitionKey(definition), name === 'milestone-harvester' ? value : undefined);
  }
  acknowledge(id = this.pending[0]?.id): void {
    const index = this.pending.findIndex((card) => card.id === id);
    const card = index < 0 ? undefined : this.pending.splice(index, 1)[0];
    if (card && !this.acknowledged.includes(card.id)) this.acknowledged.push(card.id);
  }
  snapshot() {
    return {
      acknowledged: [...this.acknowledged],
      pending: this.pending.map((card) => ({ ...card })),
    };
  }
  restore(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const d = raw as ReturnType<OnboardingState['snapshot']>;
    const valid = (id: unknown): id is string =>
      typeof id === 'string' && /^[a-z0-9.-]+@[1-9][0-9]*$/.test(id) && id.length <= 100;
    if (
      !Array.isArray(d.acknowledged) ||
      !Array.isArray(d.pending) ||
      d.acknowledged.length > 100 ||
      d.pending.length > 100 ||
      !d.acknowledged.every(valid)
    )
      return false;
    if (
      !d.pending.every(
        (c) =>
          c &&
          valid(c.id) &&
          (c.awarded === undefined ||
            (Number.isInteger(c.awarded) && c.awarded >= 0 && c.awarded <= 100)),
      )
    )
      return false;
    const ids = [...d.acknowledged, ...d.pending.map((c) => c.id)];
    if (new Set(ids).size !== ids.length) return false;
    this.acknowledged = [...d.acknowledged];
    this.pending = d.pending.map((c) => ({ ...c }));
    return true;
  }
}
