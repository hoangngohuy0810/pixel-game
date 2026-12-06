export class TargetBeacon {
  revision = 0;
  active = false;
  x = 0;
  y = 0;
  set(x: number, y: number): void {
    if (this.active && this.x === x && this.y === y) return;
    this.revision++;
    this.x = x;
    this.y = y;
    this.active = true;
  }
}
