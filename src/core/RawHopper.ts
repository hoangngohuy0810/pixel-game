export class RawHopper {
  readonly items = new Uint8Array(150);
  head = 0;
  count = 0;
  capacity = 5;
  push(type: number): boolean {
    if (this.count >= this.capacity) return false;
    this.items[(this.head + this.count) % 150] = type;
    this.count++;
    return true;
  }
  shift(): number {
    if (!this.count) return 0;
    const t = this.items[this.head];
    this.head = (this.head + 1) % 150;
    this.count--;
    return t;
  }
}
