export class ParticlePool {
  readonly capacity: number;
  readonly active: Uint8Array;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  readonly life: Float32Array;
  readonly kind: Uint8Array;
  cursor = 0;
  constructor(capacity = 768) {
    this.capacity = capacity;
    this.active = new Uint8Array(capacity);
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.life = new Float32Array(capacity);
    this.kind = new Uint8Array(capacity);
  }
  emit(x: number, y: number, kind: number, count = 6): void {
    for (let n = 0; n < count; n++) {
      const i = this.cursor++ % this.capacity,
        a = (i * 2.399963 + n) * 3;
      this.active[i] = 1;
      this.x[i] = x;
      this.y[i] = y;
      this.vx[i] = Math.cos(a) * (8 + (i % 24));
      this.vy[i] = Math.sin(a) * (8 + (i % 24));
      this.life[i] = 0.4 + (i % 7) * 0.07;
      this.kind[i] = kind;
    }
  }
  update(dt: number): void {
    for (let i = 0; i < this.capacity; i++)
      if (this.active[i]) {
        this.life[i] -= dt;
        if (this.life[i] <= 0) {
          this.active[i] = 0;
          continue;
        }
        this.x[i] += this.vx[i] * dt;
        this.y[i] += this.vy[i] * dt;
        this.vx[i] *= 1 - dt * 2;
        this.vy[i] *= 1 - dt * 2;
      }
  }
}
export class WavePool {
  readonly x = new Float32Array(16);
  readonly y = new Float32Array(16);
  readonly radius = new Float32Array(16);
  readonly life = new Float32Array(16);
  cursor = 0;
  emit(x: number, y: number): void {
    const i = this.cursor++ % 16;
    this.x[i] = x;
    this.y[i] = y;
    this.radius[i] = 0;
    this.life[i] = 1;
  }
  update(dt: number): void {
    for (let i = 0; i < 16; i++)
      if (this.life[i] > 0) {
        this.life[i] -= dt;
        this.radius[i] += dt * 220;
      }
  }
}
