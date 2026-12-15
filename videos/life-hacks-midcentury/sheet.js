// Model sheet: the glove hands and the five props. Rendered with ?test=sheet
import { PAL, setClock, shape, ink, rrect, text, paperFinish, plane } from './engine/toon.js';
import { drawHand } from './engine/chars.js';
export function drawSheet(ctx) {
  setClock(0.25);
  const W = 1080, H = 1920, F = new URL('./film.js', import.meta.url);
  ctx.fillStyle = '#F3E7CF'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'Model Sheet', 60, 110, { font: '700 72px Oleo', fill: PAL.ink, plate: PAL.mustard, off: [4, 3] });
  text(ctx, 'THE HANDS  ·  THE FIVE PROPS', 64, 160, { font: '600 26px Jost', fill: PAL.inkSoft, track: 5 });
  ink(ctx, [[60, 186], [1020, 186]], 3, { breaks: 0.2, seed: 2 });
  plane(ctx, rrect(40, 220, 1000, 360, 20), PAL.blueL, { off: [0, 0], grain: 0.2 });
  ['open', 'flat', 'point', 'grip'].forEach((k, i) => { drawHand(ctx, 120 + i * 240, 400, -0.4, k, 1, 3, PAL.white);
    text(ctx, k.toUpperCase(), 190 + i * 240, 540, { font: '500 22px Jost', fill: PAL.ink, align: 'center', track: 4 }); });
  paperFinish(ctx, W, H, 0.8);
}
