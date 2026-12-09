/** Compact, hand-free mining hammer. Local origin is the striking face centre.
 * The head and haft sit to the right/below contact so a hit never hides its ore.
 * All dimensions are projection-space pixels; caller owns timing and recoil.
 */
export const MINING_HAMMER_BOUNDS = { left: -2, top: -15, right: 41, bottom: 70 } as const;

export function drawMiningHammer(
  ctx: CanvasRenderingContext2D,
  contactX: number,
  contactY: number,
  angle: number,
  scale = 1,
): void {
  if (![contactX, contactY, angle, scale].every(Number.isFinite) || scale <= 0) return;
  ctx.save();
  ctx.translate(contactX, contactY);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  const shape = (color: string, points: readonly number[]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fill();
  };
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  // Short ash haft, dark edge, exposed grain, and a wrapped leather grip.
  shape('#17292d', [19, 4, 31, 4, 33, 65, 30, 70, 21, 69, 18, 64]);
  shape('#a88c55', [22, 6, 28, 6, 29, 64, 23, 65]);
  rect('#cfb47a', 22, 13, 2, 27);
  rect('#715c3c', 27, 17, 2, 25);
  rect('#715c3c', 24, 24, 1, 11);
  shape('#48504a', [20, 42, 31, 42, 32, 64, 29, 67, 22, 66]);
  for (let y = 44; y < 64; y += 5) {
    shape('#7c795c', [21, y, 30, y - 1, 30, y + 1, 21, y + 2]);
    rect('#303d39', 29, y + 1, 2, 3);
  }
  rect('#a89a70', 22, 66, 7, 2);
  // Forged steel silhouette. Broad face, bevels and asymmetric chipped corners.
  shape('#17292d', [-2, -9, 3, -15, 32, -15, 41, -7, 41, 8, 34, 14, 4, 13, -2, 8]);
  shape('#647d7c', [2, -8, 7, -12, 31, -12, 37, -6, 37, 6, 32, 10, 5, 10, 2, 6]);
  shape('#aac0b1', [2, -8, 7, -12, 31, -12, 35, -8, 7, -7, 4, -4]);
  shape('#39565b', [5, 6, 32, 6, 37, 2, 37, 6, 32, 10, 5, 10]);
  shape('#8fa9a1', [1, -7, 5, -6, 5, 6, 1, 7]);
  rect('#d1d3ad', 0, -5, 2, 10);
  // Socket and peen separate steel masses; restrained wear avoids noisy glitter.
  shape('#3c5658', [22, -8, 28, -8, 30, -5, 30, 5, 22, 5]);
  rect('#b0bca0', 23, -8, 4, 2);
  shape('#819993', [33, -7, 38, -4, 38, 5, 33, 7]);
  rect('#c1c9ad', 9, -4, 9, 1);
  rect('#435f61', 12, 1, 5, 1);
  rect('#213b40', 6, -10, 3, 2);
  rect('#bfcaad', 7, -8, 3, 1);
  ctx.restore();
}
