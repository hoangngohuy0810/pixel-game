import { polygon } from './StationArtwork.ts';
const SHELLS = [
  ['#1a242a', '#444942', '#64685a', '#8a8d76', '#b5b498'],
  ['#19212b', '#384650', '#56646b', '#7f8b8c', '#a6afa2'],
  ['#201d30', '#403749', '#5b5063', '#82738b', '#b1a1b2'],
  ['#16292f', '#344f54', '#537579', '#7b9d9b', '#a3c7ba'],
  ['#292725', '#4e4b40', '#73715a', '#a2a07a', '#c6bc8e'],
];
export const CORE_COLORS = ['#f4bd63', '#8bd5e6', '#c599ff', '#6beff2', '#ffdc78'];
const SILHOUETTES = [
  [-19, -16, -7, -24, 9, -23, 22, -12, 25, 4, 14, 20, -5, 24, -23, 11, -25, -3],
  [-22, -12, -12, -25, 4, -23, 19, -16, 26, -2, 19, 17, 3, 24, -16, 20, -25, 5],
  [-18, -21, 1, -25, 19, -18, 25, 1, 20, 17, 2, 24, -17, 18, -25, 1],
  [-23, -12, -8, -23, 13, -25, 23, -8, 25, 11, 9, 22, -11, 25, -24, 9],
  [-22, -17, -4, -25, 15, -20, 25, -3, 22, 17, 3, 26, -14, 18, -26, 1],
  [-24, -9, -14, -23, 7, -25, 24, -12, 25, 8, 12, 23, -8, 24, -24, 11],
];
export class GeodeArtwork {
  readonly shells: OffscreenCanvas[][][] = [];
  readonly cores: OffscreenCanvas[] = [];
  constructor() {
    for (let type = 1; type <= 5; type++) {
      const variants: OffscreenCanvas[][] = [];
      for (let variant = 0; variant < 6; variant++) {
        const damageSprites: OffscreenCanvas[] = [];
        for (let damage = 0; damage < 3; damage++) {
          const canvas = new OffscreenCanvas(64, 64),
            c = canvas.getContext('2d')!;
          c.imageSmoothingEnabled = false;
          c.translate(32, 31);
          const p = SHELLS[type - 1],
            shape = SILHOUETTES[variant];
          polygon(c, shape, p[0]);
          c.save();
          c.beginPath();
          c.moveTo(shape[0], shape[1]);
          for (let n = 2; n < shape.length; n += 2) c.lineTo(shape[n], shape[n + 1]);
          c.closePath();
          c.clip();
          polygon(c, [-25, -27, 26, -27, 26, 26, -25, 26], p[2]);
          polygon(c, [-25, -27, 6, -27, -1, -4, -24, 10], p[3]);
          polygon(c, [6, -27, 26, -20, 27, 24, 0, 25, -1, -4], p[1]);
          polygon(c, [-24, 10, -1, -4, 13, 9, 2, 26, -25, 26], p[2]);
          polygon(c, [-18, -17, -7, -22, 3, -19, -2, -12, -16, -8], p[4]);
          polygon(c, [-8, 2, 4, -4, 13, 8, 4, 16, -9, 12], p[3]);
          polygon(c, [11, -13, 19, -10, 21, -1, 12, -4], p[2]);
          for (let n = 0; n < 14; n++) {
            const x = ((n * 17 + variant * 7) % 39) - 20,
              y = ((n * 11 + variant * 9) % 39) - 20;
            c.fillStyle = n % 3 ? p[1] : p[4];
            c.fillRect(x, y, 2 + (n % 3), 1 + (n % 2));
          }
          if (damage) {
            const crack = [-10, -22, -7, -13, -1, -8, -4, 0, 3, 6, 0, 16, 6, 24];
            c.lineJoin = 'miter';
            c.strokeStyle = '#131a22';
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(crack[0], crack[1]);
            for (let n = 2; n < crack.length; n += 2) c.lineTo(crack[n], crack[n + 1]);
            c.stroke();
            c.strokeStyle = CORE_COLORS[type - 1];
            c.lineWidth = damage === 2 ? 2 : 1;
            c.stroke();
            polygon(c, [-3, -5, 4, -7, 8, 0, 3, 7, -5, 3], CORE_COLORS[type - 1]);
            c.fillStyle = '#fcf5d6';
            c.fillRect(0, -3, 3, 2);
            if (damage === 2) {
              c.strokeStyle = CORE_COLORS[type - 1];
              c.lineWidth = 2;
              c.beginPath();
              c.moveTo(-3, 0);
              c.lineTo(-13, 5);
              c.lineTo(-21, 2);
              c.moveTo(3, 5);
              c.lineTo(15, 12);
              c.lineTo(22, 9);
              c.stroke();
            }
          }
          c.restore();
          damageSprites.push(canvas);
        }
        variants.push(damageSprites);
      }
      this.shells.push(variants);
      const gem = new OffscreenCanvas(32, 32),
        g = gem.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      polygon(g, [9, 4, 21, 4, 28, 13, 17, 29, 4, 15], SHELLS[type - 1][0]);
      polygon(g, [10, 3, 21, 4, 27, 13, 16, 28, 5, 14], CORE_COLORS[type - 1]);
      polygon(g, [10, 3, 15, 12, 5, 14], '#ffffff65');
      polygon(g, [15, 12, 27, 13, 16, 28], '#0c45665c');
      polygon(g, [15, 12, 21, 4, 27, 13], '#ffffcf44');
      g.fillStyle = '#fcfff3';
      g.fillRect(11, 5, 5, 2);
      g.fillRect(11, 7, 2, 3);
      this.cores.push(gem);
    }
  }
}
