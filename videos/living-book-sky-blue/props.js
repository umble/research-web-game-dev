// New cut-paper props for "Why Is the Sky Blue?" (drawn with the library's paper toolkit; cut() = white border + card edge)
import { cut, PPM } from './art.js';
import { mulberry, TAU, lerp } from './lib.js';
import { sh, blob, crescent, INK, rr, smoothOpen } from './paper.js';

const LW = 9, LW2 = 5;
export const SPEC = ['#e8413a', '#ff8a2a', '#ffd23f', '#5cc24e', '#3d9be0', '#4a5bd1', '#8b4fd1'];   // red → violet

export function bed(wm) {
  return cut(wm, wm * .62, (x, W, H) => {
    rr(x, W * .02, H * .02, W * .2, H * .96, 18); sh(x, '#b98150', LW);                 // headboard
    rr(x, W * .82, H * .42, W * .16, H * .56, 14); sh(x, '#b98150', LW);                 // footboard
    rr(x, W * .08, H * .5, W * .86, H * .28, 20); sh(x, '#d9a36c', LW);                  // frame
    const quilt = () => { x.beginPath(); x.moveTo(W * .3, H * .42); x.quadraticCurveTo(W * .6, H * .3, W * .9, H * .44); x.lineTo(W * .92, H * .72); x.lineTo(W * .28, H * .72); x.closePath(); };
    crescent(x, quilt, '#d96f8f', 0, -22, '#f291ad'); quilt(); sh(x, null, LW);
    x.fillStyle = '#ffd6e2'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(W * (.38 + i * .12), H * .58, 12, 0, TAU); x.fill(); }
    blob(x, W * .2, H * .36, W * .1, H * .1, .05, 4); sh(x, '#fffaf0', LW2 + 1);       // pillow
    for (const px of [.12, .88]) { rr(x, W * px - 12, H * .76, 24, H * .22, 6); sh(x, '#8d5a31', LW2); }
  });
}
export function shelf(wm) {
  return cut(wm, wm * 1.5, (x, W, H) => {
    rr(x, 0, 0, W, H, 14); sh(x, '#c98d58', LW);
    const R = mulberry(12), cols = ['#e8513f', '#3d9be0', '#ffd23f', '#5cc24e', '#8b4fd1', '#ff8a2a', '#f291ad'];
    for (let r = 0; r < 3; r++) {
      const y0 = H * (.06 + r * .31), y1 = y0 + H * .25;
      rr(x, W * .07, y1, W * .86, H * .03, 4); sh(x, '#a8703f', LW2);
      let px = W * .1;
      while (px < W * .82) { const bw = W * (.07 + R() * .05), bh = (y1 - y0) * (.6 + R() * .38), tilt = R() < .15 ? .15 : 0;
        x.save(); x.translate(px + bw / 2, y1); x.rotate(tilt); rr(x, -bw / 2, -bh, bw, bh, 5); sh(x, cols[(R() * cols.length) | 0], LW2); x.restore(); px += bw + 4; }
    }
  });
}
export function windowCard(wm, sky = '#4fb3ea') {
  return cut(wm, wm * 1.15, (x, W, H) => {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sky); g.addColorStop(1, '#bfe9fa');
    rr(x, W * .1, H * .08, W * .8, H * .8, 12); x.fillStyle = g; x.fill();
    x.fillStyle = 'rgba(255,255,255,.9)'; for (const [cx, cy, s] of [[.35, .3, 1], [.68, .55, .8]]) for (let k = 0; k < 4; k++) { x.beginPath(); x.ellipse(W * cx + (k - 1.5) * 34 * s, H * cy - Math.sin(k / 3 * Math.PI) * 18 * s, 34 * s, 24 * s, 0, 0, TAU); x.fill(); }
    rr(x, W * .1, H * .08, W * .8, H * .8, 12); x.lineWidth = 22; x.strokeStyle = '#fffaf0'; x.stroke(); x.lineWidth = LW; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.moveTo(W * .5, H * .08); x.lineTo(W * .5, H * .88); x.moveTo(W * .1, H * .48); x.lineTo(W * .9, H * .48); x.lineWidth = 16; x.strokeStyle = '#fffaf0'; x.stroke(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    rr(x, W * .02, H * .86, W * .96, H * .08, 8); sh(x, '#fffaf0', LW2);                 // sill
    for (const s of [-1, 1]) { const cx = s < 0 ? W * .06 : W * .94; x.beginPath(); x.moveTo(cx - s * W * .02, H * .02); x.quadraticCurveTo(cx + s * W * .14, H * .45, cx + s * W * .02, H * .84); x.lineTo(cx - s * W * .08, H * .84); x.lineTo(cx - s * W * .08, H * .02); x.closePath(); sh(x, '#b79be8', LW); }
  });
}
export function rocket(hm) {
  return cut(hm * .5, hm, (x, W, H) => {
    const b = () => { x.beginPath(); x.moveTo(W * .5, 0); x.bezierCurveTo(W * .95, H * .25, W * .8, H * .7, W * .72, H * .82); x.lineTo(W * .28, H * .82); x.bezierCurveTo(W * .2, H * .7, W * .05, H * .25, W * .5, 0); x.closePath(); };
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(W * .5 + s * W * .2, H * .6); x.lineTo(W * .5 + s * W * .48, H * .96); x.lineTo(W * .5 + s * W * .22, H * .86); x.closePath(); sh(x, '#e8413a', LW2); }
    crescent(x, b, '#d8dde6', 20, 0, '#fffaf0'); b(); sh(x, null, LW);
    x.beginPath(); x.arc(W * .5, H * .38, W * .14, 0, TAU); sh(x, '#7cc6ef', LW2);
  });
}
export function books(wm) {
  return cut(wm, wm * .7, (x, W, H) => {
    const c = ['#3d9be0', '#ffd23f', '#e8513f', '#5cc24e'];
    for (let i = 0; i < 4; i++) { x.save(); x.translate(W / 2 + (i % 2 ? 8 : -10), H - i * H * .24 - H * .12); x.rotate((i % 2 ? .04 : -.05)); rr(x, -W * (.46 - i * .05), -H * .11, W * (.92 - i * .1), H * .22, 6); sh(x, c[i], LW2); x.restore(); }
  });
}
export function plant(hm) {
  return cut(hm * .7, hm, (x, W, H) => {
    for (const [a, l] of [[-.6, .7], [-.2, .9], [.25, .85], [.6, .65], [0, .6]]) { x.save(); x.translate(W / 2, H * .62); x.rotate(a); x.beginPath(); x.ellipse(0, -H * l * .4, W * .09, H * l * .4, 0, 0, TAU); sh(x, '#5cbf4a', LW2); x.restore(); }
    x.beginPath(); x.moveTo(W * .22, H * .6); x.lineTo(W * .78, H * .6); x.lineTo(W * .68, H); x.lineTo(W * .32, H); x.closePath(); sh(x, '#e07a35', LW);
  });
}
// a sun disc with a face (no stick: it rides a pull-tab track)
export function sunDisc(rm, glow = '#ffd84a', shade = '#ffb02a', rays = '#ffb52e') {
  return cut(rm * 2.7, rm * 2.7, (x, W, H) => {
    const cx = W / 2, cy = H / 2, r = rm * PPM;
    x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, rad = i % 2 ? r * 1.08 : r * 1.3; x.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } x.closePath(); sh(x, rays, LW);
    const disk = () => { x.beginPath(); x.arc(cx, cy, r * .9, 0, TAU); };
    crescent(x, disk, shade, 26, 26, glow); disk(); sh(x, null, LW);
    x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = 11;
    x.beginPath(); x.moveTo(cx - r * .42, cy - r * .05); x.quadraticCurveTo(cx - r * .28, cy - r * .22, cx - r * .14, cy - r * .05); x.moveTo(cx + r * .14, cy - r * .05); x.quadraticCurveTo(cx + r * .28, cy - r * .22, cx + r * .42, cy - r * .05); x.stroke();
    x.beginPath(); x.moveTo(cx - r * .25, cy + r * .25); x.quadraticCurveTo(cx, cy + r * .48, cx + r * .25, cy + r * .25); x.stroke();
    x.beginPath(); x.ellipse(cx - r * .55, cy + r * .2, r * .14, r * .08, 0, 0, TAU); x.ellipse(cx + r * .55, cy + r * .2, r * .14, r * .08, 0, 0, TAU); x.fillStyle = 'rgba(255,110,80,.45)'; x.fill();
  }, { ay: .5 });
}
// pull-tab: a cardboard tab with an arrow and "PULL"
export function pullTab(wm) {
  return cut(wm, wm * .42, (x, W, H) => {
    rr(x, 0, H * .12, W, H * .76, H * .3); sh(x, '#f4e6c8', LW);
    x.font = `700 ${H * .38}px Fredoka`; x.fillStyle = '#d8423a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PULL', W * .58, H * .52);
    x.beginPath(); x.moveTo(W * .1, H * .5); x.lineTo(W * .26, H * .3); x.lineTo(W * .26, H * .7); x.closePath(); x.fillStyle = '#d8423a'; x.fill();
  }, { ay: .5, ax: .5, border: 10 });
}
// glass prism (triangle card with highlights)
export function prism(hm) {
  return cut(hm * 1.05, hm, (x, W, H) => {
    const p = () => { x.beginPath(); x.moveTo(W * .5, 0); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); };
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f3fbff'); g.addColorStop(.5, '#cfe9f7'); g.addColorStop(1, '#a9d4ee');
    p(); x.fillStyle = g; x.fill();
    x.save(); p(); x.clip(); x.globalAlpha = .55; SPEC.forEach((c, i) => { x.fillStyle = c; x.fillRect(W * .55 + i * W * .05, H * .45, W * .05, H * .6); }); x.restore();
    x.beginPath(); x.moveTo(W * .5, H * .08); x.lineTo(W * .5, H * .95); x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke();
    x.beginPath(); x.moveTo(W * .38, H * .3); x.lineTo(W * .2, H * .7); x.lineWidth = 10; x.stroke();
    p(); sh(x, null, LW);
  });
}
// a light strip: a straight paper band (length lm, width wm), left end = anchor
export function strip(lm, wm, col, o = {}) {
  return cut(lm, wm, (x, W, H) => {
    rr(x, 0, 0, W, H, H * .5); x.fillStyle = col; x.fill();
    x.fillStyle = 'rgba(255,255,255,.28)'; rr(x, H * .3, H * .12, W - H * .6, H * .22, H * .11); x.fill();
    rr(x, 0, 0, W, H, H * .5); x.lineWidth = LW2; x.strokeStyle = INK; x.stroke();
  }, { ax: 0, ay: .5, border: 8, pad: 22, ...o });
}
// a wiggly wave strip (short wavelength = more wiggles)
export function wave(lm, wm, col, n) {
  return cut(lm, wm, (x, W, H) => {
    x.beginPath(); for (let i = 0; i <= 120; i++) { const u = i / 120; x.lineTo(u * W, H / 2 + Math.sin(u * n * TAU) * H * .32); }
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = H * .36 + 10; x.strokeStyle = INK; x.stroke(); x.lineWidth = H * .36; x.strokeStyle = col; x.stroke();
  }, { ax: .5, ay: .5, border: 8, pad: 22 });
}
// an air "molecule": two joined round bits with a tiny face (N2/O2 are pairs of atoms)
export function molecule(rm, seed, col = '#eef0fb') {
  return cut(rm * 3.4, rm * 2, (x, W, H) => {
    const r = rm * PPM, R = mulberry(seed), tone = ['#eef0fb', '#f6ecfa', '#eaf6f3'][(R() * 3) | 0];
    for (const cx of [W * .3, W * .7]) { const p = () => { x.beginPath(); x.arc(cx, H / 2, r * .95, 0, TAU); }; crescent(x, p, '#c9cde6', 10, 12, col === '#eef0fb' ? tone : col); p(); sh(x, null, LW2 + 1); }
    x.fillStyle = INK; for (const dx of [-.07, .07]) { x.beginPath(); x.ellipse(W * (.5 + dx), H * .46, r * .07, r * .12, 0, 0, TAU); x.fill(); }
    x.beginPath(); x.moveTo(W * .46, H * .62); x.quadraticCurveTo(W * .5, H * .7, W * .54, H * .62); x.lineWidth = 5; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke();
  }, { ay: .5, border: 9, pad: 22 });
}
export function hillBand(wm, hm, col, shade, seed) {
  return cut(wm, hm, (x, W, H) => {
    const R = mulberry(seed), pts = [];
    for (let i = 0; i <= 6; i++) pts.push([W * i / 6, H * (.15 + R() * .5)]);
    const p = () => { x.beginPath(); x.moveTo(0, H + 30); x.lineTo(0, pts[0][1]); smoothOpen(x, pts, false); x.lineTo(W, H + 30); x.closePath(); };
    crescent(x, p, shade, 30, 24, col); p(); sh(x, null, LW);
  });
}
export function cottage(hm) {
  return cut(hm, hm, (x, W, H) => {
    rr(x, W * .15, H * .42, W * .7, H * .58, 8); sh(x, '#f4d2a6', LW);
    x.beginPath(); x.moveTo(W * .05, H * .46); x.lineTo(W * .5, H * .05); x.lineTo(W * .95, H * .46); x.closePath(); sh(x, '#c9513f', LW);
    rr(x, W * .55, H * .55, W * .18, H * .18, 6); sh(x, '#ffd766', LW2);
    rr(x, W * .25, H * .62, W * .16, H * .38, 6); sh(x, '#8d5a31', LW2);
  });
}
// the sky card that stays up at the end
export function skyCard(wm) {
  return cut(wm, wm * .72, (x, W, H) => {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3d9be0'); g.addColorStop(1, '#bfe6fa');
    rr(x, 0, 0, W, H, 18); x.fillStyle = g; x.fill();
    x.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { x.beginPath(); x.ellipse(W * .38 + (k - 1.5) * 40, H * .62 - Math.sin(k / 3 * Math.PI) * 22, 40, 28, 0, 0, TAU); x.fill(); }
    x.beginPath(); x.arc(W * .78, H * .26, H * .12, 0, TAU); x.fillStyle = '#ffd84a'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
    rr(x, 0, 0, W, H, 18); x.lineWidth = LW; x.strokeStyle = INK; x.stroke();
  }, { border: 16 });
}
// small open book the kids read (front art: two pages with lines; glows in the opening)
export function miniPages(wm) {
  return cut(wm, wm * .42, (x, W, H) => {
    for (const s of [0, 1]) {
      x.save(); x.translate(s * W / 2, 0);
      x.beginPath(); x.moveTo(6, H * .14); x.quadraticCurveTo(W * .25, H * .02, W * .5 - 4, H * .1); x.lineTo(W * .5 - 4, H); x.quadraticCurveTo(W * .25, H * .9, 6, H * .98); x.closePath(); sh(x, '#fffaf0', LW2);
      x.strokeStyle = 'rgba(90,80,70,.4)'; x.lineWidth = 4; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(W * .06, H * (.3 + i * .12)); x.lineTo(W * .42, H * (.28 + i * .12)); x.stroke(); }
      x.restore();
    }
  }, { border: 6, pad: 16 });
}
