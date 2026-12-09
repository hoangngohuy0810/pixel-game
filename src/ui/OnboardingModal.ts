import type { Simulation } from '../core/Simulation.ts';
import { definitionFor, type Illustration } from '../core/OnboardingCatalog.ts';
import './onboarding.css';

function illustration(kind: Illustration): string {
  const color = kind === 'heavy' ? '#c5a2ff' : kind === 'zero' ? '#8bebed' : '#f4d079';
  const gem = `<path d="M104 62h32l16 20-32 39-32-39z" fill="${color}" stroke="#243b4b" stroke-width="4"/><path d="m104 62 4 20 12 39 12-39 4-20M88 82h64" fill="none" stroke="#edf8ed" stroke-width="3"/>`;
  const machine = `<path d="M38 78h44v28H38z" fill="#6b9da9"/><path d="M44 66h27v12H44z" fill="#d6c6a0"/><path d="M82 84h12v12H82z" fill="#e8c665"/><path d="M32 106h57v8H32z" fill="#263848"/><path d="M48 83h14v10H48z" fill="#9fe4eb"/>`;
  const scene =
    kind === 'return'
      ? machine +
        `<path d="M105 90h98m-20-18 18 18-18 18M112 65h72" stroke="#8bebed" stroke-width="6" fill="none"/>`
      : kind === 'cleanup'
        ? `<path d="M65 42h110v92H65zM65 65h110M65 88h110M65 111h110M92 42v92M120 42v92M147 42v92" stroke="#6b9297" fill="#213d45" stroke-width="3"/><path d="m83 88 21 21 48-51" fill="none" stroke="#f4d079" stroke-width="9"/>`
        : kind === 'complete'
          ? `<path d="m120 35 17 30 35 7-25 25 4 36-31-16-31 16 4-36-25-25 35-7z" fill="#f4d079" stroke="#8d754b" stroke-width="4"/>`
          : kind === 'intro'
            ? machine +
              `<path d="M100 90h25m-8-8 8 8-8 8" stroke="#d8d9bc" fill="none" stroke-width="4"/><path d="M148 75h20v34h-20z" fill="#8b927f"/><path d="M191 63h10v48h-10z" fill="#ac8457"/><path d="M180 60h32v14h-32z" fill="#a1bec3"/>`
            : kind === 'fleet'
              ? machine +
                `<g transform="translate(103 0)">${machine}</g><path d="M111 47v24m-12-12h24" stroke="#efd58a" stroke-width="5"/>`
              : gem +
                (kind === 'zero'
                  ? `<path d="M88 136h64m-55 8h46m-55-108h64" stroke="#7ec8d8" stroke-width="3"/>`
                  : kind === 'resonant'
                    ? `<path d="M62 65 45 52m18 55-21 12m136-54 18-13m-17 55 20 12" stroke="#eacc82" stroke-width="5"/>`
                    : `<path d="M97 134h46v7H97z" fill="#798292"/>`);
  return `<svg viewBox="0 0 240 170" aria-hidden="true" shape-rendering="crispEdges"><path fill="#13242f" d="M0 0h240v170H0z"/><path d="M16 150h208M16 28h208" stroke="#294653" stroke-width="2"/>${scene}</svg>`;
}
export class OnboardingModal {
  readonly dialog = document.createElement('dialog');
  private previousFocus: HTMLElement | null = null;
  private showing: string | null = null;
  constructor(
    private sim: Simulation,
    private persist: () => void,
    private suspend: () => void,
  ) {
    this.dialog.id = 'onboarding-modal';
    this.dialog.setAttribute('aria-labelledby', 'onboarding-title');
    this.dialog.setAttribute('aria-describedby', 'onboarding-copy');
    this.dialog.innerHTML = `<div id="onboarding-art"></div><small>NHẬT KÝ KHÁM PHÁ</small><h2 id="onboarding-title"></h2><p id="onboarding-copy"></p><p class="onboarding-pause">Trò chơi đang tạm dừng. Chỉ tiếp tục khi bạn bấm nút bên dưới.</p><button id="onboarding-confirm" autofocus>Đã hiểu · Tiếp tục</button>`;
    document.body.append(this.dialog);
    this.dialog.addEventListener('cancel', (e) => e.preventDefault());
    // A backdrop click intentionally has no action. Only this button acknowledges.
    this.dialog.querySelector('button')!.addEventListener('click', () => {
      this.sim.onboarding.acknowledge(this.showing ?? undefined);
      this.persist();
      this.showing = null;
      if (this.blocking) this.render();
      else {
        this.dialog.close();
        this.previousFocus?.focus();
      }
    });
  }
  get blocking(): boolean {
    return this.sim.onboarding.pending.some((card) => !!definitionFor(card.id));
  }
  event(name: string, value: number): void {
    this.sim.onboarding.event(name, value);
  }
  update(): void {
    if (!this.blocking) return;
    // Do not stack native modal dialogs over an already-open menu.
    if (!this.dialog.open && document.querySelector('dialog[open]')) return;
    if (!this.dialog.open) {
      this.previousFocus = document.activeElement as HTMLElement;
      this.suspend();
      this.dialog.showModal();
      this.persist();
    }
    this.render();
  }
  private render(): void {
    const card = this.sim.onboarding.pending.find((card) => !!definitionFor(card.id));
    if (!card || this.showing === card.id) return;
    const definition = definitionFor(card.id);
    // Preserve unknown future IDs without rendering stale or invented claims.
    if (!definition) {
      this.sim.onboarding.acknowledge(this.showing ?? undefined);
      this.persist();
      this.showing = null;
      if (this.blocking) this.render();
      else this.dialog.close();
      return;
    }
    this.showing = card.id;
    const title = definition.title;
    const template =
      card.awarded === 0 && definition.noAwardCopy ? definition.noAwardCopy : definition.copy;
    const copy = template
      .replace('{awarded}', String(card.awarded ?? 0))
      .replace('{pending}', String(this.sim.pendingResources));
    this.dialog.querySelector('#onboarding-art')!.innerHTML = illustration(definition.illustration);
    this.dialog.querySelector('#onboarding-title')!.textContent = title;
    this.dialog.querySelector('#onboarding-copy')!.textContent = copy;
    this.dialog.querySelector<HTMLButtonElement>('button')!.focus();
  }
}
