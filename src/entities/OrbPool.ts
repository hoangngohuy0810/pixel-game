export class OrbPool {
  readonly capacity = 4096;
  readonly active = new Uint8Array(this.capacity);
  readonly x = new Float32Array(this.capacity);
  readonly y = new Float32Array(this.capacity);
  readonly type = new Uint8Array(this.capacity);
  readonly owner = new Int16Array(this.capacity).fill(-1);
  readonly age = new Float32Array(this.capacity);
  count = 0;
  cursor = 0;
  spawn(x: number, y: number, type: number, owner = -1): number {
    for (let n = 0; n < this.capacity; n++) {
      const i = (this.cursor + n) % this.capacity;
      if (this.active[i]) continue;
      this.cursor = (i + 1) % this.capacity;
      this.active[i] = 1;
      this.x[i] = x;
      this.y[i] = y;
      this.type[i] = type;
      this.owner[i] = owner;
      this.age[i] = 0;
      this.count++;
      return i;
    }
    throw new Error('Resource pool exhausted: conservation invariant broken');
  }
  remove(i: number): void {
    if (this.active[i]) {
      this.active[i] = 0;
      this.owner[i] = -1;
      this.count--;
    }
  }
}
