export class TargetBeacon {
  active = false;
  x = 0;
  y = 0;
  set(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.active = true;
  }
}
