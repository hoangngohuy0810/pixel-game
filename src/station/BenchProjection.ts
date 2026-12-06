/** Perspective for the work surface, independent of the simulation's bench coordinates. */
export class BenchProjection {
  width = 640;
  height = 480;
  get windowY(): number {
    return Math.max(70, Math.round(this.height * 0.19));
  }
  get back(): number {
    return this.height * 0.49;
  }
  get depth(): number {
    return this.height * 0.34;
  }
  projectY(y: number): number {
    return this.back + ((y - 220) / 220) * this.depth;
  }
  scale(y: number): number {
    return 0.72 + ((y - 220) / 220) * 0.34;
  }
  projectX(x: number, y: number): number {
    return this.width / 2 + (x / 480 - 0.5) * this.width * this.scale(y);
  }
  unprojectY(y: number): number {
    return 220 + ((y - this.back) / this.depth) * 220;
  }
  unprojectX(x: number, y: number): number {
    const by = this.unprojectY(y);
    return ((x - this.width / 2) / (this.width * this.scale(by)) + 0.5) * 480;
  }
}
