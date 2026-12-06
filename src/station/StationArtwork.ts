import { BenchProjection } from './BenchProjection.ts';
type C = OffscreenCanvasRenderingContext2D;
function rect(c: C, x: number, y: number, w: number, h: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function polygon(
  c: CanvasRenderingContext2D | C,
  points: readonly number[],
  color: string,
): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(Math.round(points[0]), Math.round(points[1]));
  for (let i = 2; i < points.length; i += 2)
    c.lineTo(Math.round(points[i]), Math.round(points[i + 1]));
  c.closePath();
  c.fill();
}
function bolt(c: C, x: number, y: number): void {
  rect(c, x - 2, y - 2, 4, 4, '#101820');
  rect(c, x - 1, y - 2, 3, 1, '#a2aaa3');
  rect(c, x - 1, y, 2, 1, '#46545c');
}
function strip(c: C, x: number, y: number, width: number): void {
  rect(c, x, y, width, 6, '#111b23');
  rect(c, x + 1, y, width - 2, 1, '#41525b');
  for (let i = 4; i < width - 4; i += 8) rect(c, x + i, y + 2, 3, 2, '#263740');
}
function jar(c: C, x: number, y: number, color: string): void {
  rect(c, x - 10, y - 29, 20, 30, '#14232b');
  rect(c, x - 8, y - 27, 16, 25, '#35525a');
  rect(c, x - 6, y - 24, 3, 19, '#91aaa45c');
  rect(c, x - 5, y - 12, 11, 8, color);
  rect(c, x - 11, y - 31, 22, 4, '#6c7977');
  rect(c, x - 9, y - 34, 18, 3, '#283a43');
  rect(c, x - 8, y - 2, 16, 2, '#78918b');
  rect(c, x - 6, y - 13, 3, 2, '#dcf4c6');
}
function toolRack(c: C, x: number, y: number, w: number): void {
  rect(c, x - 4, y - 5, w + 8, 88, '#101a22');
  rect(c, x, y, w, 80, '#34424a');
  for (let sy = y + 5; sy < y + 77; sy += 8)
    for (let sx = x + 5; sx < x + w - 4; sx += 8) rect(c, sx, sy, 1, 1, '#12232d');
  rect(c, x, y, w, 2, '#6b7875');
  rect(c, x, y + 79, w, 3, '#101a22');
  // Open-ended spanner, brush, fine chisel, pliers: each has its own silhouette.
  const tx = x + 11;
  rect(c, tx, y + 24, 4, 37, '#7d918f');
  polygon(
    c,
    [tx - 4, y + 12, tx + 2, y + 9, tx + 8, y + 12, tx + 8, y + 22, tx + 3, y + 26, tx - 4, y + 22],
    '#a8b4a7',
  );
  rect(c, tx, y + 10, 4, 9, '#34424a');
  rect(c, tx - 2, y + 56, 8, 10, '#697d7b');
  if (w > 48) {
    rect(c, x + 33, y + 20, 4, 29, '#a88353');
    rect(c, x + 27, y + 49, 17, 7, '#77664a');
    for (let i = 0; i < 6; i++) rect(c, x + 27 + i * 3, y + 56, 2, 12 - (i % 2) * 3, '#c4ac79');
    rect(c, x + 54, y + 23, 3, 37, '#a7b2ad');
    rect(c, x + 51, y + 59, 9, 16, '#946746');
    rect(c, x + 52, y + 62, 7, 2, '#c19765');
  }
  if (w > 87) {
    polygon(
      c,
      [
        x + 80,
        y + 25,
        x + 76,
        y + 16,
        x + 80,
        y + 13,
        x + 85,
        y + 23,
        x + 91,
        y + 13,
        x + 95,
        y + 16,
        x + 91,
        y + 27,
      ],
      '#adb2a6',
    );
    rect(c, x + 81, y + 27, 4, 26, '#527c7b');
    rect(c, x + 88, y + 27, 4, 26, '#527c7b');
    rect(c, x + 83, y + 24, 7, 5, '#6c807c');
  }
  bolt(c, x + 3, y + 3);
  bolt(c, x + w - 4, y + 3);
}
export function createStationArtwork(p: BenchProjection): OffscreenCanvas {
  const w = p.width,
    h = p.height,
    mid = w / 2,
    back = p.back,
    front = back + p.depth;
  const canvas = new OffscreenCanvas(w, h),
    c = canvas.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  // Structural depth: ceiling, receding bulkheads, recessed back wall.
  rect(c, 0, 0, w, h, '#101a23');
  polygon(c, [0, 0, w, 0, w - 42, 42, 42, 42], '#0a1018');
  rect(c, 36, 35, w - 72, back - 18, '#26353e');
  rect(c, 43, 42, w - 86, back - 34, '#1d2c35');
  polygon(c, [0, 0, 39, 35, 39, back + 35, 0, front + 15], '#18262e');
  polygon(c, [w, 0, w - 39, 35, w - 39, back + 35, w, front + 15], '#101b23');
  for (let x = 48; x < w - 40; x += 80) {
    rect(c, x, 44, 2, back - 43, '#13212b');
    rect(c, x + 2, 44, 1, back - 43, '#34434a');
  }
  rect(c, 38, 34, w - 76, 4, '#53615f');
  rect(c, 38, 39, w - 76, 4, '#0e1c25');
  for (let x = 54; x < w - 45; x += 45) bolt(c, x, 36);
  // Cable conduits with couplers; quiet broad panels between the fittings.
  strip(c, 48, 52, w - 96);
  strip(c, 48, back - 19, w - 96);
  rect(c, w - 48, 59, 5, back - 66, '#0a131c');
  rect(c, w - 46, 59, 1, back - 66, '#53625f');
  for (let y = 64; y < back - 20; y += 28) rect(c, w - 50, y, 9, 4, '#394a50');
  // Window into space, with thick pressure ring and multiple glass facets.
  const ww = w < 500 ? 112 : 144,
    wx = mid - ww / 2,
    wy = p.windowY,
    wh = Math.min(96, back - 100);
  polygon(
    c,
    [
      wx + 13,
      wy - 8,
      wx + ww - 13,
      wy - 8,
      wx + ww + 8,
      wy + 13,
      wx + ww + 8,
      wy + wh - 10,
      wx + ww - 11,
      wy + wh + 8,
      wx + 12,
      wy + wh + 8,
      wx - 8,
      wy + wh - 10,
      wx - 8,
      wy + 12,
    ],
    '#0d1720',
  );
  polygon(
    c,
    [
      wx + 13,
      wy - 5,
      wx + ww - 13,
      wy - 5,
      wx + ww + 5,
      wy + 13,
      wx + ww + 5,
      wy + wh - 12,
      wx + ww - 13,
      wy + wh + 5,
      wx + 13,
      wy + wh + 5,
      wx - 5,
      wy + wh - 12,
      wx - 5,
      wy + 13,
    ],
    '#7d8882',
  );
  polygon(
    c,
    [
      wx + 15,
      wy,
      wx + ww - 15,
      wy,
      wx + ww,
      wy + 15,
      wx + ww,
      wy + wh - 15,
      wx + ww - 15,
      wy + wh,
      wx + 15,
      wy + wh,
      wx,
      wy + wh - 15,
      wx,
      wy + 15,
    ],
    '#09131f',
  );
  rect(c, wx + 20, wy + 3, ww - 40, 2, '#3d5864');
  for (let i = 0; i < 20; i++)
    rect(
      c,
      wx + 14 + ((i * 37) % (ww - 28)),
      wy + 8 + ((i * i * 13) % Math.max(5, wh - 20)),
      i % 6 === 0 ? 2 : 1,
      1,
      '#637f90',
    );
  polygon(
    c,
    [wx + 18, wy + 5, wx + 40, wy + 5, wx + 10, wy + wh - 18, wx + 6, wy + wh - 24],
    '#4d77831b',
  );
  for (const [x, y] of [
    [wx + 7, wy + 6],
    [wx + ww - 7, wy + 6],
    [wx + 7, wy + wh - 6],
    [wx + ww - 7, wy + wh - 6],
  ])
    bolt(c, x, y);
  rect(c, mid - 44, wy + wh + 14, 88, 15, '#12212b');
  c.fillStyle = '#8daca9';
  c.font = '7px monospace';
  c.fillText('DUST SECTOR / 01', mid - 36, wy + wh + 24);
  // Left specimen shelf, with lip, bottles, folded notebook and taped sample labels.
  const shelfX = 54,
    shelfW = Math.max(50, mid - ww / 2 - 72);
  rect(c, shelfX, back - 84, shelfW, 56, '#17262e');
  rect(c, shelfX, back - 36, shelfW, 8, '#60706d');
  rect(c, shelfX, back - 34, shelfW, 2, '#9ca18c');
  polygon(c, [shelfX + 4, back - 28, shelfX + 4, back - 12, shelfX + 16, back - 28], '#344b50');
  jar(c, shelfX + 20, back - 37, '#b18b4c');
  if (shelfW > 80) jar(c, shelfX + 53, back - 37, '#4e9b9d');
  rect(c, shelfX + 5, back - 79, 38, 13, '#b8aa7b');
  rect(c, shelfX + 9, back - 75, 25, 1, '#695d43');
  rect(c, shelfX + 9, back - 71, 18, 1, '#695d43');
  if (shelfW > 90) {
    rect(c, shelfX + shelfW - 29, back - 52, 24, 13, '#4b686c');
    rect(c, shelfX + shelfW - 28, back - 52, 2, 13, '#a9b2a1');
  }
  // Purpose-built instrument rack and ventilation outlet.
  const rackX = mid + ww / 2 + 22,
    rackW = Math.max(45, w - rackX - 53);
  toolRack(c, rackX, back - 114, rackW);
  strip(c, rackX, back - 21, rackW);
  // Articulated task lamp, warm shade, mechanical hinge and power cable.
  const lampX = w * 0.2,
    lampY = back - 61;
  polygon(
    c,
    [lampX - 31, back - 5, lampX - 15, back - 5, lampX + 5, lampY - 42, lampX - 1, lampY - 45],
    '#111c23',
  );
  polygon(
    c,
    [lampX - 27, back - 7, lampX - 19, back - 7, lampX + 8, lampY - 42, lampX + 3, lampY - 44],
    '#53686b',
  );
  polygon(
    c,
    [lampX + 4, lampY - 42, lampX + 12, lampY - 42, lampX + 40, lampY - 9, lampX + 35, lampY - 4],
    '#748580',
  );
  rect(c, lampX + 1, lampY - 46, 12, 9, '#293d44');
  bolt(c, lampX + 7, lampY - 42);
  polygon(
    c,
    [lampX + 27, lampY - 12, lampX + 46, lampY - 18, lampX + 61, lampY + 3, lampX + 21, lampY + 13],
    '#4b6264',
  );
  polygon(
    c,
    [lampX + 23, lampY + 9, lampX + 60, lampY, lampX + 57, lampY + 6, lampX + 26, lampY + 15],
    '#f3d49a',
  );
  rect(c, lampX + 35, lampY + 7, 15, 3, '#fff1c3');
  // Table: a large plane in perspective, layered thickness, wood courses and metal wear.
  polygon(
    c,
    [w * 0.11, back - 6, w * 0.89, back - 6, w + 16, front + 18, -16, front + 18],
    '#0a141c',
  );
  polygon(c, [w * 0.12, back, w * 0.88, back, w + 8, front, -8, front], '#6b6252');
  polygon(c, [w * 0.13, back + 3, w * 0.87, back + 3, w + 4, front - 5, -4, front - 5], '#81735c');
  // Boards recede toward the vanishing point; grain remains aligned with each board.
  for (let n = 1; n < 9; n++) {
    const u = n / 9,
      bx = w * 0.13 + u * w * 0.74,
      fx = -4 + u * (w + 8);
    polygon(c, [bx, back + 3, bx + 1, back + 3, fx + 1, front - 5, fx, front - 5], '#4f4d43');
  }
  for (let i = 0; i < 74; i++) {
    const v = ((i * 37) % 97) / 97,
      u = ((i * 29) % 101) / 101,
      y = back + 7 + v * (p.depth - 18);
    const left = p.projectX(6, 220 + v * 220),
      right = p.projectX(474, 220 + v * 220),
      x = left + u * (right - left);
    rect(c, x, y, 3 + (i % 5) * 2, 1, i % 3 === 0 ? '#b7a17a' : '#5e594a');
  }
  polygon(c, [-8, front, w + 8, front, w + 5, front + 22, -5, front + 22], '#374549');
  rect(c, 0, front, w, 3, '#9d9e85');
  rect(c, 0, front + 18, w, 4, '#101d25');
  for (let x = 12; x < w; x += 44) bolt(c, x, front + 9);
  // Warm task-light footprint, dithered edges instead of an airbrushed glow.
  polygon(
    c,
    [lampX + 25, lampY + 16, lampX + 59, lampY + 7, w * 0.72, front - 5, w * 0.12, front - 5],
    '#edbc6620',
  );
  for (let n = 0; n < 18; n++)
    rect(
      c,
      w * 0.14 + ((n * 53) % (w * 0.5)),
      back + 12 + ((n * 17) % Math.max(10, p.depth - 28)),
      2,
      1,
      '#edc4861f',
    );
  // Central replaceable leather work mat and stitched perimeter.
  const x0 = p.projectX(85, 250),
    x1 = p.projectX(395, 250),
    y0 = p.projectY(250),
    xb0 = p.projectX(85, 425),
    xb1 = p.projectX(395, 425),
    y1 = p.projectY(425);
  polygon(c, [x0 + 3, y0 + 4, x1 + 5, y0 + 4, xb1 + 7, y1 + 5, xb0 - 3, y1 + 5], '#302d28');
  polygon(c, [x0, y0, x1, y0, xb1, y1, xb0, y1], '#374748');
  polygon(c, [x0 + 3, y0 + 3, x1 - 3, y0 + 3, xb1 - 4, y1 - 4, xb0 + 4, y1 - 4], '#425552');
  for (let n = 0; n < 25; n++) {
    const u = n / 24;
    rect(c, x0 + 5 + u * (x1 - x0 - 10), y0 + 6, 2, 1, '#87917a');
    rect(c, xb0 + 6 + u * (xb1 - xb0 - 12), y1 - 7, 2, 1, '#7c8975');
  }
  for (let n = 0; n < 34; n++) {
    const u = ((n * 31) % 97) / 97,
      v = ((n * 23) % 83) / 83,
      x = p.projectX(100 + u * 280, 265 + v * 140),
      y = p.projectY(265 + v * 140);
    rect(c, x, y, 4 + (n % 5), 1, n % 2 ? '#59695c' : '#304845');
  }
  // Side ledges, folded rag, pocket notebook and bench vise, kept outside the ore work area.
  polygon(c, [8, back + 55, w * 0.15, back + 27, w * 0.17, front - 18, 5, front - 2], '#485656');
  polygon(
    c,
    [w - 8, back + 55, w * 0.85, back + 27, w * 0.83, front - 18, w - 5, front - 2],
    '#34464a',
  );
  const ragX = w * 0.075,
    ragY = front - 45;
  polygon(
    c,
    [ragX - 14, ragY - 16, ragX + 20, ragY - 20, ragX + 27, ragY + 7, ragX - 11, ragY + 14],
    '#8a998b',
  );
  polygon(
    c,
    [ragX - 8, ragY - 12, ragX + 14, ragY - 16, ragX + 20, ragY + 4, ragX - 8, ragY + 9],
    '#b3b79b',
  );
  for (let i = 0; i < 4; i++) rect(c, ragX - 4 + i * 5, ragY - 10, 1, 17, '#798a7c');
  const viseX = w * 0.91,
    viseY = front - 26;
  rect(c, viseX - 18, viseY - 20, 35, 18, '#182d35');
  rect(c, viseX - 14, viseY - 25, 27, 5, '#6b8380');
  rect(c, viseX - 3, viseY - 4, 6, 18, '#82908a');
  rect(c, viseX - 19, viseY + 10, 36, 4, '#617a77');
  rect(c, viseX - 22, viseY + 7, 4, 10, '#384b50');
  rect(c, viseX + 15, viseY + 7, 4, 10, '#384b50');
  // Foreground: the operator's knees/footwell, not a detached floating tabletop.
  polygon(c, [0, front + 22, w, front + 22, w, h, 0, h], '#0b141c');
  polygon(c, [w * 0.23, front + 24, w * 0.77, front + 24, w * 0.88, h, w * 0.12, h], '#18282f');
  rect(c, w * 0.28, front + 28, w * 0.44, 4, '#34484b');
  for (let i = 0; i < 8; i++)
    rect(c, w * 0.31 + i * w * 0.047, front + 39, 2, h - front - 43, '#233b42');
  rect(c, 0, 0, w, 3, '#070d13');
  rect(c, 0, h - 4, w, 4, '#070d13');
  return canvas;
}
