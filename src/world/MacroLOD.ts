import type { Simulation } from '../core/Simulation.ts';
export class MacroLOD {
  readonly fading = new Float32Array(256);
  timer = 0;
  cleaned = 0;
  static level(zoom: number): number {
    return zoom > 3 ? 1 : zoom >= 1.5 ? 2 : 4;
  }
  update(sim: Simulation, dt: number): void {
    const threshold = sim.superResonance ? 0.6 : 0.75;
    if (sim.zoom < 1.5 || sim.superResonance) {
      this.timer += dt;
      if (this.timer >= 0.2) {
        this.timer = 0;
        for (let b = 0; b < 256; b++) {
          if (this.fading[b]) continue;
          const x = (b % 16) * 4,
            y = Math.floor(b / 16) * 4;
          let initial = 0,
            removed = 0,
            ordinary = 0;
          for (let oy = 0; oy < 4; oy++)
            for (let ox = 0; ox < 4; ox++) {
              const i = (y + oy) * 64 + x + ox;
              if (!sim.grid.original[i]) continue;
              initial++;
              if (!sim.grid.type[i]) removed++;
              else if (sim.grid.type[i] <= 2) ordinary++;
            }
          if (initial && ordinary && removed / initial > threshold) {
            this.fading[b] = 0.001;
            for (let oy = 0; oy < 4; oy++)
              for (let ox = 0; ox < 4; ox++) {
                const i = (y + oy) * 64 + x + ox;
                if (sim.grid.type[i] <= 2) sim.grid.reveal(i);
              }
          }
        }
      }
    } else {
      this.timer = 0;
    }
    for (let b = 0; b < 256; b++)
      if (this.fading[b]) {
        this.fading[b] += dt;
        if (this.fading[b] < 0.35) continue;
        const x = (b % 16) * 4,
          y = Math.floor(b / 16) * 4;
        for (let oy = 0; oy < 4; oy++)
          for (let ox = 0; ox < 4; ox++) {
            const i = (y + oy) * 64 + x + ox;
            if (sim.grid.type[i] && sim.grid.type[i] <= 2) {
              sim.hitTile(i, 255);
              this.cleaned++;
            }
          }
        this.fading[b] = 0;
      }
  }
}
