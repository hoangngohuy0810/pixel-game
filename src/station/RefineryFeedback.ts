/** Bounded presentation state. Never alters resources or simulation timing. */
export class RefineryFeedback {
  readonly hits: { at: number; x: number; y: number; broken: boolean }[] = [];
  depositAt = -100;
  depositAmount = 0;
  private groupAt = -100;
  impact(at: number, x: number, y: number, broken: boolean): void {
    const prior = this.hits.find((hit) => hit.x === x && hit.y === y);
    if (prior) Object.assign(prior, { at, broken });
    else {
      if (this.hits.length >= 6) this.hits.shift();
      this.hits.push({ at, x, y, broken });
    }
  }
  deposit(at: number, amount: number): void {
    // Fixed windows prevent an endlessly growing popup during high throughput.
    if (at - this.groupAt >= 0.3 || at < this.groupAt) {
      this.groupAt = at;
      this.depositAmount = 0;
    }
    this.depositAmount += amount;
    this.depositAt = at;
  }
}
