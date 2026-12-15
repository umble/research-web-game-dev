// "Five Little Fixes": five household tips in the mid-century cartoon style, 1080×1920.
// A rules card stamps on, each tip opens through its medallion (or a side colour-block wipe),
// and the film ends back on the card, where every medallion has become a window onto its result.
// 120 BPM grid: beat 0.5 s, bar 2 s. Every time below is in seconds on that grid.
import { PAL, setClock, shape, plane, ink, rays, ellipse, rect, rrect, spline, move, xform, star, sparkle, text, fit, measure, arrow, dashed,
  paperFinish, kidney, clamp, lerp, seg, ss, eo, eio, back, twos, TAU, hash } from './engine/toon.js';
import { drawHand } from './engine/chars.js';

const W = 1080, H = 1920;
export const BPM = 120, BEAT = 0.5, DUR = 46;
const NAVY = '#3B4766';
const COL = {
  paper: '#F3E7CF', ink: '#2B2320', accent: '#D9472B', hook: PAL.blueL, card: PAL.blueD,
  grounds: [PAL.teal, PAL.mustard, PAL.blue, PAL.avocado, '#EE9A84'],
};
const STR = {
  en: { kicker: 'Little fixes', title: 'FIVE EVERYDAY TIPS', head: n => `TIP ${n} OF 5`, tips: [
    { title: 'Rubber band', tag: 'Grip!', label: 'Rubber band grips the lid' },
    { title: 'Wooden spoon', tag: 'No boil-over', label: 'Spoon keeps the foam down' },
    { title: 'Wet paper towel', tag: '~15 min', label: 'Wet towel chills a can' },
    { title: 'Binder clips', tag: 'Tidy', label: 'Clips hold your cables' },
    { title: 'Slice of bread', tag: 'Tiny bits too', label: 'Bread lifts glass bits' }] },
  id: { kicker: 'Trik kecil', title: 'LIMA TIPS SEHARI-HARI', head: n => `TIPS ${n} DARI 5`, tips: [
    { title: 'Karet gelang', tag: 'Anti licin!', label: 'Karet bikin tutup nggak licin' },
    { title: 'Sendok kayu', tag: 'Nggak meluap', label: 'Sendok tahan busa meluap' },
    { title: 'Tisu basah', tag: '±15 menit', label: 'Tisu basah dinginkan kaleng' },
    { title: 'Penjepit kertas', tag: 'Rapi', label: 'Penjepit merapikan kabel' },
    { title: 'Sepotong roti', tag: 'Serpihan pun ikut', label: 'Roti angkat serpihan kaca' }] },
};
let LANG = 'en', TXT = STR.en, TIPS = STR.en.tips;
// sections; `in` = how the section arrives
const S = [
  { kind: 'hook', t0: 0, t1: 4 },
  { kind: 'card', t0: 4, t1: 10, in: 'wipeUp' },
  { kind: 'tip', i: 0, t0: 10, t1: 16, in: 'iris' },
  { kind: 'tip', i: 1, t0: 16, t1: 22, in: 'wipeR' },
  { kind: 'tip', i: 2, t0: 22, t1: 28, in: 'iris' },
  { kind: 'tip', i: 3, t0: 28, t1: 34, in: 'wipeL' },
  { kind: 'tip', i: 4, t0: 34, t1: 40, in: 'iris' },
  { kind: 'final', t0: 40, t1: 46, in: 'reverse' },
];
const LINES_EN = {
  hook: [0.6, 'Stuck again?'], card: [4.2, 'Here are five little fixes.'],
  t1a: [10.2, 'Tip one. Put a rubber band round the lid.'], t1b: [13.6, 'Now it turns.'],
  t2a: [16.2, 'Tip two. Lay a wooden spoon across the pot.'], t2b: [19.2, 'The foam stays down.'],
  t3a: [22.2, 'Tip three. Wrap a can in a wet paper towel.'], t3b: [25.4, 'About fifteen minutes in the freezer.'],
  t4a: [28.2, 'Tip four. Clip binder clips to the desk.'], t4b: [31.6, 'Your cables stay put.'],
  t5a: [34.1, 'Tip five. Press bread on broken glass.'], t5b: [37.3, 'It picks up the tiny bits.'],
  outro: [43.0, 'Five fixes. Save this for later.'],
};
// Indonesian: same slots; tip 5's line opens during its iris (J-cut) so it ends before the silence at 36.5
const LINES_ID = {
  hook: [0.6, 'Susah dibuka lagi?'], card: [4.2, 'Nih, lima trik kecil.'],
  t1a: [10.2, 'Tips satu: lilitkan karet di tutupnya.'], t1b: [13.6, 'Sekarang bisa diputar.'],
  t2a: [16.2, 'Tips dua: taruh sendok kayu di panci.'], t2b: [19.2, 'Busanya nggak meluap.'],
  t3a: [22.2, 'Tips tiga: bungkus kaleng pakai tisu basah.'], t3b: [25.4, 'Sekitar lima belas menit di freezer.'],
  t4a: [28.2, 'Tips empat: jepit kabel di tepi meja.'], t4b: [31.6, 'Kabelmu tetap rapi.'],
  t5a: [33.82, 'Tips lima: tekan roti ke pecahan kaca.'], t5b: [37.3, 'Serpihan kecil ikut terangkat.'],
  outro: [43.0, 'Lima trik. Simpan buat nanti!'],
};
let D = {}, V = [], SUBS = [], EVS = [];

// ------------------------------------------------------------------ colour helpers
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const tint = (c, k) => mix(c, '#FFFFFF', k), shade = (c, k) => mix(c, '#2B2320', k);

// ------------------------------------------------------------------ timeline
export function setup(durs, lang = 'en') {
  D = durs || {}; LANG = STR[lang] ? lang : 'en'; TXT = STR[LANG]; TIPS = TXT.tips;
  const LINES = LANG === 'id' ? LINES_ID : LINES_EN;
  V = Object.entries(LINES).map(([id, [t, txt]]) => ({ id, t, text: txt, dur: D[id] ?? txt.split(/\s+/).length / 2.8 + 0.2 }));
  SUBS = V.map((v, i) => {
    const nx = V[i + 1], read = v.text.length / 15 + 1;
    let t1 = v.t + Math.max(1.8, v.dur + 0.6, read);
    if (nx) t1 = Math.min(t1, nx.t - 0.06); else t1 = DUR;
    return { t0: v.t, t1, text: v.text };
  });
  buildEvents();
}
export const section = t => S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1];
export function srtCues() { return SUBS.map(s => ({ ...s })); }
export function events() { return EVS; }
const ev = (t, type, o = {}) => EVS.push({ t: +t.toFixed(4), type, ...o });

// ------------------------------------------------------------------ helpers
function cam(ctx, cx, cy, z = 1) { ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-cx, -cy); }
const w2s = (x, y, c) => [W / 2 + c.z * (x - c.cx), H / 2 + c.z * (y - c.cy)];
const LP = (a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]);
function bg(ctx, col) { ctx.fillStyle = col; ctx.fillRect(-3000, -3000, 7000, 8000); }
const pop = (t, t0, d = 0.28) => back(seg(t, t0, t0 + d), 1.9);
let REC = null;                                  // text recorder for TEXTS(t)
function rec(id, str, x0, y0, x1, y1, pass) { if (REC) REC.push({ id, text: str, x0, y0, x1, y1, ...(pass ? { pass: true } : {}) }); }

// glove hand on a navy sleeve with a tomato cuff; the sleeve comes in from `sh` (off-frame), bows by `bend`
function arm(ctx, sh, wr, a, kind = 'open', side = 1, k = 2, bend = 0.12) {
  const dx = wr[0] - sh[0], dy = wr[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  const el = [(sh[0] + wr[0]) / 2 - dy / L * L * bend, (sh[1] + wr[1]) / 2 + dx / L * L * bend];
  const cuff = [wr[0] - Math.cos(a) * 10 * k, wr[1] - Math.sin(a) * 10 * k];
  const P = spline([sh, el, cuff], false, 10), sw = 15 * k;
  ink(ctx, P, sw + 8, { seed: 41, taper: false, wob: 0.06 });
  ink(ctx, move(P, 3, 2), sw, { seed: 42, taper: false, wob: 0.05, color: NAVY });
  const c0 = [wr[0] - Math.cos(a) * 15 * k, wr[1] - Math.sin(a) * 15 * k], c1 = [wr[0] - Math.cos(a) * 2 * k, wr[1] - Math.sin(a) * 2 * k];
  ink(ctx, [c0, c1], sw + 10, { seed: 43, taper: false, wob: 0.05, color: COL.ink });
  ink(ctx, move([c0, c1], 3, 2), sw + 2, { seed: 44, taper: false, wob: 0.04, color: COL.accent });
  drawHand(ctx, wr[0], wr[1], a, kind, side, k, PAL.white);
}

// 1950s caption card, inside the 9:16 safe zone
function subtitle(ctx, t) {
  const cue = SUBS.find(s => t >= s.t0 && t < s.t1); if (!cue) return;
  const a = Math.min(ss(seg(t, cue.t0, cue.t0 + 0.16)), cue.t1 >= DUR ? 1 : 1 - ss(seg(t, cue.t1 - 0.16, cue.t1)));
  const f = fit(ctx, cue.text, '500 {px}px Jost', 44, 860, 1, 30);
  const w = measure(ctx, f.lines[0], f.font) + 130, h = 84, x = W / 2 - w / 2, y = 1136;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 10);
  shape(ctx, rrect(x, y, w, h, 14), { fill: COL.paper, line: 3.4, seed: 901, grain: 0.15, breaks: 0.08, off: [5, 5] });
  star(ctx, x + 32, y + h / 2, 14, { n: 8, inner: 0.4, fill: COL.accent, off: [0, 0], rot: t * 0.8 });
  star(ctx, x + w - 32, y + h / 2, 14, { n: 8, inner: 0.4, fill: COL.accent, off: [0, 0], rot: -t * 0.8 });
  text(ctx, f.lines[0], W / 2, y + h / 2 + f.px * 0.34, { font: f.font, fill: COL.ink, align: 'center' });
  ctx.restore();
}
// step header: ink badge + "TIP n OF 5" + slab title, slides in on twos
function stepHeader(ctx, t, s) {
  const k = eo(seg(twos(t), s.t0 + 0.05, s.t0 + 0.4)); if (k <= 0) return;
  const n = s.i + 1, title = TIPS[s.i].title, small = TXT.head(n);
  ctx.save(); ctx.translate(-(1 - k) * 700, 0);
  shape(ctx, ellipse(112, 398, 54, 54, 40), { fill: COL.ink, line: 0, seed: 700, grain: 0.1, off: [0, 0] });
  text(ctx, String(n), 112, 420, { font: '62px Slab', fill: COL.paper, align: 'center' });
  text(ctx, small, 190, 372, { font: '600 26px Jost', fill: COL.ink, track: 6 });
  const f = fit(ctx, title, '{px}px Slab', 62, 820, 1, 40);
  text(ctx, f.lines[0], 188, 440, { font: f.font, fill: COL.ink, plate: PAL.white, off: [4, 4] });
  ctx.restore();
  if (k >= 1) { rec('hdr-small', small, 190, 348, 190 + measure(ctx, small, '600 26px Jost', 6), 380);
    rec('hdr-title', title, 188, 440 - f.px, 188 + measure(ctx, f.lines[0], f.font), 452); }
}
// detail tag: paper card with an accent star, pops on its beat
function tag(ctx, t, t0, str, x, y, id) {
  const k = pop(t, t0); if (k <= 0) return;
  const f = fit(ctx, str, '600 {px}px Jost', 44, 620, 1, 28);
  const w = measure(ctx, f.lines[0], f.font) + 110, h = 78, X = x - w / 2;
  ctx.save(); ctx.translate(x, y + h / 2); ctx.scale(k, k); ctx.translate(-x, -(y + h / 2));
  shape(ctx, rrect(X, y, w, h, 14), { fill: COL.paper, line: 3.6, seed: 710, grain: 0.15, off: [6, 5] });
  star(ctx, X + 40, y + h / 2, 18, { n: 8, inner: 0.42, fill: COL.accent, off: [0, 0], rot: t * 0.6 });
  text(ctx, f.lines[0], X + 72, y + h / 2 + f.px * 0.35, { font: f.font, fill: COL.ink });
  ctx.restore();
  if (k >= 1) rec(id, str, X, y, X + w, y + h);
}
// frame-in-frame call-out circle with a dashed leader to its subject
function callout(ctx, t, t0, cx, cy, r, inner, bgc, leader) {
  const k = back(seg(t, t0, t0 + 0.32), 1.5); if (k <= 0) return;
  const R = r * k;
  if (leader) { const a = Math.atan2(leader[1] - cy, leader[0] - cx); dashed(ctx, LP([cx + Math.cos(a) * (R + 14), cy + Math.sin(a) * (R + 14)], leader), 4, 14, 10, -t * 40, COL.ink, clamp(k)); shape(ctx, ellipse(leader[0], leader[1], 9, 9, 12), { fill: COL.ink, line: 0, off: [0, 0], grain: 0 }); }
  calloutDisc(ctx, cx, cy, R, k, inner, bgc);
}
function calloutDisc(ctx, cx, cy, R, k, inner, bgc, ring = true) {
  if (ring) shape(ctx, ellipse(cx, cy, R + 16, R + 16, 72), { fill: COL.paper, line: 4.5, seed: 720, grain: 0.15, breaks: 0.05 });
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  ctx.fillStyle = bgc; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.translate(cx, cy); ctx.scale(k, k); inner(ctx); ctx.restore();
  ink(ctx, ellipse(cx, cy, R, R, 72), 4, { closed: true, seed: 721, breaks: 0.1 });
}
// numbered medallion (card rows, and the stamp that lands one beat before an iris)
function medallion(ctx, x, y, i, r, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate((1 - Math.min(1, k)) * 0.4);
  star(ctx, 0, 0, r * 1.22, { n: 16, inner: 0.84, fill: PAL.white, off: [0, 0], rot: i * 0.2 });
  shape(ctx, ellipse(0, 0, r, r, 64), { fill: COL.grounds[i], line: 5, seed: 730 + i, grain: 0.3 });
  text(ctx, String(i + 1), 0, r * 0.38, { font: `${Math.round(r * 1.1)}px Slab`, fill: COL.ink, plate: PAL.white, off: [4, 4], align: 'center' });
  ctx.restore();
  if (k >= 1) rec('med' + i, String(i + 1), x - r, y - r, x + r, y + r, true);
}
function medallionAt(ctx, t, tStamp, x, y, i) { const k = pop(t, tStamp, 0.24); if (k > 0) medallion(ctx, x, y, i, 96, k); }

// ------------------------------------------------------------------ the lower frame: furniture fronts under the action
function tablecloth(ctx, col, y0) {
  plane(ctx, rect(-200, y0, 1500, 1200), col, { grain: 0.3 });
  for (let r = 0; r < 7; r++) for (let q = 0; q < 6; q++) {
    const x = 90 + q * 190 + (r % 2) * 95, y = y0 + 150 + r * 150;
    if ((r + q) % 2) star(ctx, x, y, 34, { n: 4, inner: 0.22, fill: tint(col, 0.22), off: [0, 0], rot: 0.2 });
    else plane(ctx, kidney(x, y, 34, 0.4 * r), shade(col, 0.12), { grain: 0.1 });
  }
}
function stoveFront(ctx, y0) {
  plane(ctx, rect(-200, y0, 1500, 1200), '#E9DFC8', { grain: 0.3 });
  ink(ctx, [[-100, y0 + 4], [1200, y0 + 6]], 4, { seed: 31 });
  for (let i = 0; i < 4; i++) { const x = 220 + i * 210, y = y0 + 130; shape(ctx, ellipse(x, y, 40, 40, 30), { fill: PAL.white, line: 4, seed: 32 + i, grain: 0.15 });
    ink(ctx, [[x, y], [x + Math.cos(-1.2 + i * 0.7) * 30, y + Math.sin(-1.2 + i * 0.7) * 30]], 6, { seed: 36 + i }); }
  shape(ctx, rrect(150, y0 + 220, 780, 26, 13), { fill: PAL.chrome, line: 3.5, seed: 40, grain: 0.1 });
  shape(ctx, rrect(110, y0 + 290, 860, 520, 24), { fill: '#E9DFC8', line: 4.5, seed: 41, grain: 0.2 });
  shape(ctx, rrect(220, y0 + 360, 640, 300, 18), { fill: PAL.inkSoft, line: 4, seed: 42, grain: 0.3, shade: [{ pts: rect(250, y0 + 380, 60, 260), color: PAL.chromeD, alpha: 0.35 }] });
}
function cabinets(ctx, col, y0) {
  plane(ctx, rect(-200, y0, 1500, 1200), shade(col, 0.15), { grain: 0.3 });
  [[50, 470], [560, 470]].forEach(([x, w], i) => { shape(ctx, rrect(x, y0 + 50, w, 640, 18), { fill: tint(col, 0.2), line: 4, seed: 50 + i, grain: 0.25 });
    shape(ctx, rrect(x + (i ? 40 : w - 64), y0 + 120, 24, 150, 12), { fill: PAL.chrome, line: 3, seed: 52 + i, grain: 0.1 }); });
}
function drawers(ctx, col, y0) {
  for (let r = 0; r < 3; r++) [[60, 440], [580, 440]].forEach(([x, w], i) => { const y = y0 + 40 + r * 250;
    shape(ctx, rrect(x, y, w, 210, 16), { fill: shade(col, 0.12), line: 4, seed: 60 + r * 2 + i, grain: 0.25 });
    shape(ctx, rrect(x + w / 2 - 60, y + 90, 120, 26, 13), { fill: PAL.kraftL, line: 3, seed: 70 + r * 2 + i, grain: 0.1 }); });
}

// ------------------------------------------------------------------ props
function jar(ctx, x, by, s, o = {}) {
  const { phase = 0, lift = 0, tilt = 0, band = 0, glass = '#D9EAE2' } = o;
  shape(ctx, rrect(x - 150 * s, by - 360 * s, 300 * s, 360 * s, 46 * s), { fill: glass, line: 4.5, seed: 100, grain: 0.2,
    shade: [{ pts: rrect(x - 132 * s, by - 262 * s, 264 * s, 246 * s, 34 * s), color: PAL.coralD },
      { pts: rect(x - 112 * s, by - 330 * s, 26 * s, 290 * s), color: PAL.white, alpha: 0.7 },
      { pts: rect(x + 92 * s, by - 300 * s, 14 * s, 200 * s), color: PAL.white, alpha: 0.5 }] });
  shape(ctx, rrect(x - 84 * s, by - 214 * s, 168 * s, 108 * s, 12 * s), { fill: COL.paper, line: 3, seed: 101, grain: 0.15 });
  [[-22, -168], [18, -172]].forEach(([dx, dy], i) => shape(ctx, ellipse(x + dx * s, by + dy * s, 20 * s, 20 * s, 20), { fill: COL.accent, line: 2.5, seed: 102 + i, grain: 0.1 }));
  ink(ctx, [[x - 22 * s, by - 186 * s], [x - 4 * s, by - 226 * s], [x + 18 * s, by - 190 * s]], 2.5, { seed: 104 });
  shape(ctx, rrect(x - 118 * s, by - 402 * s, 236 * s, 50 * s, 12 * s), { fill: glass, line: 4, seed: 105, grain: 0.2 });
  ctx.save(); ctx.translate(x, by - 400 * s - lift * s); ctx.rotate(tilt);
  shape(ctx, rrect(-134 * s, -64 * s, 268 * s, 68 * s, 12 * s), { fill: PAL.mustard, line: 4.5, seed: 106, grain: 0.3,
    shade: [{ pts: rect(70 * s, -64 * s, 64 * s, 68 * s), color: PAL.mustardD, alpha: 0.6 }] });
  for (let i = 0; i < 12; i++) {
    const px = -124 * s + (((i * 22 + phase * 22) % 264) + 264) % 264 * s * 0.94;
    ink(ctx, [[px, -54 * s], [px, -8 * s]], 2.6 * Math.max(0.5, s), { seed: 107 + i, color: PAL.mustardD, taper: false });
  }
  if (band > 0) shape(ctx, rrect(-138 * s, -42 * s, 276 * s, 24 * s, 8 * s), { fill: PAL.brownL, line: 3, seed: 120, grain: 0.2 });
  ctx.restore();
}
function pot(ctx, x, by, s, o = {}) {
  const { foam = 0, t = 0 } = o, rim = by - 260 * s;
  [-1, 1].forEach((d, i) => shape(ctx, rrect(x + d * 200 * s - (d > 0 ? 0 : 70 * s), by - 220 * s, 70 * s, 34 * s, 14 * s), { fill: COL.ink, line: 0, seed: 130 + i, grain: 0.1 }));
  shape(ctx, rrect(x - 200 * s, rim, 400 * s, 260 * s, 30 * s), { fill: PAL.teal, line: 4.5, seed: 132, grain: 0.3,
    shade: [{ pts: rect(x + 110 * s, rim, 90 * s, 260 * s), color: PAL.tealD, alpha: 0.6 }, { pts: rect(x - 170 * s, rim + 30 * s, 22 * s, 200 * s), color: PAL.tealL, alpha: 0.7 }] });
  shape(ctx, ellipse(x, rim, 212 * s, 34 * s, 48), { fill: PAL.tealD, line: 4, seed: 133, grain: 0.2 });
  shape(ctx, ellipse(x, rim + 6 * s, 190 * s, 24 * s, 48), { fill: foam > -0.2 ? '#F8F2E4' : PAL.tealL, line: 0, seed: 134, grain: 0.1 });
  if (foam > 0) {
    const top = [], n = 14;
    for (let j = 0; j <= n; j++) { const u = j / n, xx = x + (-206 + 412 * u) * s; top.push([xx, rim - foam * 96 * s - Math.sin(u * Math.PI) * 30 * s * foam - (j % 2 ? 14 : 0) * s * foam]); }
    const P = [...spline(top, false, 4), [x + 206 * s, rim + 8 * s], [x - 206 * s, rim + 8 * s]];
    shape(ctx, P, { fill: '#FBF6EA', line: 3.6, seed: 135, grain: 0.1 });
    if (foam > 0.85) [-150, 40, 170].forEach((dx, i) => { const d = (34 + 16 * i) * s * seg(foam, 0.85, 1); shape(ctx, rrect(x + dx * s - 13 * s, rim - 4 * s, 26 * s, d + 20 * s, 13 * s), { fill: '#FBF6EA', line: 3, seed: 136 + i, grain: 0.1 }); });
    for (let j = 0; j < 5; j++) { const bx = x + (-140 + j * 70) * s, ph = (twos(t) * 3 + j * 0.37) % 1; ink(ctx, ellipse(bx, rim - foam * 70 * s - ph * 20 * s, 10 * s * (1 - ph * 0.5), 10 * s * (1 - ph * 0.5), 14), 2.4, { closed: true, seed: 140 + j }); }
  } else {
    for (let j = 0; j < 4; j++) { const ph = (twos(t) * 2 + j * 0.29) % 1; ink(ctx, ellipse(x + (-110 + j * 72) * s, rim + 6 * s, 8 * s * ph + 2, 5 * s * ph + 1, 12), 2, { closed: true, seed: 150 + j, alpha: 1 - ph }); }
  }
}
function spoon(ctx, x, y, a, s) {
  const P = xform(rrect(-40, -11, 330, 22, 11), x, y, a, s), B = xform(ellipse(-90, 0, 66, 40, 30), x, y, a, s);
  shape(ctx, P, { fill: PAL.kraft, line: 3.8, seed: 160, grain: 0.35 });
  shape(ctx, B, { fill: PAL.kraft, line: 3.8, seed: 161, grain: 0.35, shade: [{ pts: xform(ellipse(-96, 4, 44, 24, 24), x, y, a, s), color: PAL.kraftD, alpha: 0.6 }] });
}
function can(ctx, x, by, s, o = {}) {
  const { towel = 0, frost = 0, t = 0 } = o;
  shape(ctx, rect(x - 76 * s, by - 232 * s, 152 * s, 220 * s), { fill: PAL.chrome, line: 4, seed: 170, grain: 0.2,
    shade: [{ pts: rect(x + 40 * s, by - 232 * s, 36 * s, 220 * s), color: PAL.chromeD, alpha: 0.6 }] });
  shape(ctx, ellipse(x, by - 12 * s, 76 * s, 16 * s, 30, 0, Math.PI), { fill: PAL.chromeD, line: 3.6, seed: 171, grain: 0.1 });
  shape(ctx, ellipse(x, by - 232 * s, 76 * s, 16 * s, 30), { fill: PAL.chrome, line: 3.6, seed: 172, grain: 0.1 });
  shape(ctx, rect(x - 76 * s, by - 196 * s, 152 * s, 150 * s), { fill: PAL.mustard, line: 3.2, seed: 173, grain: 0.3, off: [4, 3] });
  star(ctx, x, by - 121 * s, 42 * s, { n: 8, inner: 0.45, fill: PAL.white, off: [0, 0] });
  if (towel > 0) {
    const w = 168 * s * towel, X = x - 84 * s;
    shape(ctx, rrect(X, by - 210 * s, w, 182 * s, 10 * s), { fill: '#FBF6EA', line: 3.6, seed: 175, grain: 0.15 });
    for (let j = 0; j < 3; j++) ink(ctx, [[X + 6, by - (186 - j * 16) * s], [X + w - 6, by - (186 - j * 16) * s]], 3, { seed: 176 + j, color: PAL.blue, taper: false });
    if (towel > 0.9) for (let j = 0; j < 3; j++) { const ph = (twos(t) * 1.5 + j * 0.33) % 1; shape(ctx, ellipse(X + (30 + j * 54) * s, by - 20 * s + ph * 40 * s, 6 * s, 9 * s, 12), { fill: PAL.blueL, line: 2, seed: 179 + j, grain: 0, alpha: 1 - ph }); }
  }
  if (frost > 0) {
    ctx.save(); ctx.globalAlpha *= frost;
    shape(ctx, rect(x - 76 * s, by - 232 * s, 152 * s, 220 * s), { fill: '#EAF4F8', line: 0, seed: 182, grain: 0.1, alpha: 0.55, off: [0, 0] });
    for (let j = 0; j < 22; j++) shape(ctx, ellipse(x + (hash(j, 1) - 0.5) * 140 * s, by - (20 + hash(j, 2) * 200) * s, 4 * s, 4 * s, 8), { fill: PAL.white, line: 0, grain: 0, off: [0, 0] });
    ctx.restore();
  }
}
function timerDial(ctx, cx, cy, r, ang, seed = 190) {
  shape(ctx, ellipse(cx, cy, r, r, 48), { fill: PAL.white, line: Math.max(3, r * 0.05), seed, grain: 0.15 });
  for (let j = 0; j < 12; j++) { const a = j * TAU / 12; ink(ctx, [[cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78], [cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9]], Math.max(2, r * 0.04), { seed: seed + 1 + j, taper: false }); }
  ink(ctx, [[cx, cy], [cx + Math.cos(ang) * r * 0.72, cy + Math.sin(ang) * r * 0.72]], Math.max(3, r * 0.08), { color: COL.accent, seed: seed + 20 });
  shape(ctx, ellipse(cx, cy, r * 0.1, r * 0.1, 12), { fill: COL.ink, line: 0, off: [0, 0], grain: 0 });
}
function clip(ctx, x, y, s, open = 0) {
  const lift = open * 16 * s;
  ink(ctx, [[x - 26 * s, y + 4 * s], [x - 22 * s, y - 70 * s - lift], [x + 22 * s, y - 70 * s - lift], [x + 26 * s, y + 4 * s]], 6 * s, { color: PAL.chromeD, seed: 200, taper: false });
  ink(ctx, [[x - 26 * s, y + 4 * s], [x - 22 * s, y - 70 * s - lift], [x + 22 * s, y - 70 * s - lift], [x + 26 * s, y + 4 * s]], 3 * s, { color: PAL.chrome, seed: 201, taper: false });
  shape(ctx, [[x - 44 * s, y - 6 * s], [x + 44 * s, y - 6 * s], [x + 34 * s, y + 54 * s], [x - 34 * s, y + 54 * s]], { fill: COL.ink, line: 0, seed: 202, grain: 0.1 });
  ink(ctx, [[x - 30 * s, y + 2 * s], [x + 30 * s, y + 2 * s]], 3 * s, { color: PAL.inkSoft, seed: 203 });
}
const BREAD = [[-100, 70], [-104, -30], [-128, -84], [-84, -128], [0, -122], [84, -128], [128, -84], [104, -30], [100, 70], [60, 96], [-60, 96]];
function bread(ctx, x, y, s, o = {}) {
  const { flip = 1, bits = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * Math.max(0.04, Math.abs(flip)), s);
  shape(ctx, spline(BREAD, true, 6), { fill: PAL.kraft, line: 4.5 / s, seed: 210, grain: 0.35 });
  shape(ctx, spline(BREAD.map(([a, b]) => [a * 0.84, b * 0.84 - 4]), true, 6), { fill: '#F4DDB0', line: 0, seed: 211, grain: 0.3 });
  for (let j = 0; j < 16; j++) shape(ctx, ellipse((hash(j, 3) - 0.5) * 150, (hash(j, 4) - 0.5) * 160 - 6, 5 + hash(j, 5) * 5, 3 + hash(j, 6) * 3, 10), { fill: PAL.kraftL, line: 0, grain: 0, off: [0, 0] });
  if (flip < 0 && bits > 0) SHARDS.slice(0, 12).forEach((sh, j) => shard(ctx, (hash(j, 7) - 0.5) * 150, (hash(j, 8) - 0.5) * 150, sh.r * 0.7, sh.a, j));
  ctx.restore();
}
const SHARDS = Array.from({ length: 16 }, (_, j) => ({ x: 460 + (hash(j, 11) - 0.5) * 380, y: 900 + (hash(j, 12) - 0.5) * 260, r: 10 + hash(j, 13) * 16, a: hash(j, 14) * TAU }));
function shard(ctx, x, y, r, a, j, glint = 0) {
  const P = xform([[0, -r], [r * 0.8, r * 0.3], [-r * 0.2, r * 0.9], [-r * 0.7, -r * 0.1]], x, y, a, 1);
  shape(ctx, P, { fill: '#DCEFF4', line: 2.2, seed: 220 + j, grain: 0, off: [2, 2] });
  ink(ctx, [[x - r * 0.2, y - r * 0.4], [x + r * 0.2, y]], 2, { color: PAL.white, seed: 240 + j, taper: false });
  if (glint > 0) sparkle(ctx, x + r * 0.3, y - r * 0.5, r * 1.3 * glint, { fill: PAL.white });
}

// ------------------------------------------------------------------ HOOK 0–4: two hands lose to a jar
function sceneHook(ctx, t, s) {
  const u = t, tu = twos(u);
  bg(ctx, COL.hook);
  const c = { cx: 540, cy: 960, z: lerp(1, 1.03, ss(seg(u, 0.6, 4))) };
  ctx.save(); cam(ctx, c.cx, c.cy, c.z);
  plane(ctx, kidney(860, 520, 300, 0.3), tint(COL.hook, 0.4), { grain: 0.2 });
  tablecloth(ctx, shade(COL.hook, 0.18), 1100);
  ink(ctx, [[-100, 1100], [1200, 1102]], 4.5, { breaks: 0.25, seed: 5 });
  // twist attempts at 0.6 and 2.0: anticipation (wind back), twist, slip (recoil)
  const tw = k => { const a = seg(tu, k, k + 0.3), b = seg(tu, k + 0.3, k + 0.6), r = seg(tu, k + 0.6, k + 0.8);
    return { rot: 0.18 * ss(a) - 0.4 * eo(b) * (1 - r) + 0 * r, slip: r > 0 && r < 1 ? Math.sin(r * Math.PI) : 0 }; };
  const A = tw(0.6), B = tw(2.0), T = tu < 1.6 ? A : B;
  const shake = (tu > 0.9 && tu < 1.4) || (tu > 2.3 && tu < 2.8) ? (Math.floor(tu * 12) % 2 ? 3 : -3) : 0;
  jar(ctx, 540 + shake, 1100, 1.6, { phase: 0 });
  arm(ctx, [-140, 1500], [196, 870], -0.1, 'open', 1, 2.6, -0.1);
  const lw = [800 + T.slip * 40, 400 - T.slip * 50];
  arm(ctx, [1260, 120], lw, Math.PI + 0.55 + T.rot, 'grip', -1, 2.6, 0.12);
  // strain lines while twisting
  if ((tu > 0.9 && tu < 1.4) || (tu > 2.3 && tu < 2.8)) for (let i = 0; i < 3; i++) ink(ctx, [[880 + i * 26, 320 - i * 30], [910 + i * 30, 300 - i * 36]], 5, { seed: 20 + i });
  const sk = pop(t, 2.6, 0.3);
  if (sk > 0) { star(ctx, 930, 260, 46 * sk, { n: 6, inner: 0.45, fill: PAL.white, line: 3, off: [0, 0] });
    for (let i = 0; i < 2; i++) shape(ctx, xform(spline([[0, -26], [12, 0], [0, 12], [-12, 0]], true, 4), 990 + i * 46, 330 + i * 30, 0.3, sk), { fill: PAL.blueL, line: 3, seed: 30 + i, grain: 0 }); }
  ctx.restore();
  return { focus: [540, 600] };
}

// ------------------------------------------------------------------ THE CARD (4–10) and the ticked card (40–46)
const ROW = i => 590 + i * 108, MX = 190, MR = 48;
function cardBase(ctx, t, final) {
  bg(ctx, COL.card);
  rays(ctx, 540, 700, 28, 1600, tint(COL.card, 0.12), { rot: (final ? Math.min(t, 43) : t) * 0.03, alpha: 0.8 });
  for (let i = 0; i < 4; i++) sparkle(ctx, [90, 990, 120, 960][i], [190, 210, 1240, 1270][i], 26 + (i % 2) * 12, { fill: i % 2 ? COL.accent : PAL.white, rot: 0.1 * i });
  shape(ctx, rrect(70, 250, 940, 860, 34), { fill: COL.paper, line: 5, seed: 300, grain: 0.2, off: [9, 8] });
  ink(ctx, [[140, 516], [940, 516]], 3.5, { seed: 301, breaks: 0.15 });
}
function cardTitles(ctx, t, kk, kt, idp) {
  if (kk > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 160 + 760 * eo(kk), H); ctx.clip();
    text(ctx, TXT.kicker, 540, 400, { font: '700 104px Oleo', fill: COL.ink, plate: PAL.white, off: [6, 6], rot: -0.04, align: 'center', maxW: 760 }); ctx.restore();
    if (kk >= 1) rec(idp + 'kicker', TXT.kicker, 230, 300, 850, 420); }
  if (kt > 0) { ctx.save(); ctx.translate(540, 470); ctx.scale(kt, kt); ctx.translate(-540, -470);
    const f = fit(ctx, TXT.title, '{px}px Slab', 66, 820, 1, 44);
    text(ctx, f.lines[0], 540, 490, { font: f.font, fill: COL.ink, plate: COL.accent, off: [5, 4], align: 'center' }); ctx.restore();
    if (kt >= 1) rec(idp + 'title', TXT.title, 130, 430, 950, 500); }
}
function sceneCard(ctx, t, s) {
  cardBase(ctx, t, false);
  cardTitles(ctx, t, seg(t, 5.0, 5.6), pop(t, 6.0, 0.3), '');
  for (let i = 0; i < 5; i++) {
    const y = ROW(i);
    dashed(ctx, LP([280, y + 26], [850, y + 26]), 3, 12, 10, 0, tint(COL.ink, 0.45));
    shape(ctx, rrect(884, y - 30, 60, 60, 10), { fill: PAL.white, line: 3.5, seed: 320 + i, grain: 0.1 });
    const k = pop(t, 7.0 + i * 0.5, 0.26);
    if (k > 0) medallion(ctx, MX, y, i, MR, k);
  }
  return { focus: [MX, ROW(0)] };
}
// the five windows: each medallion shows its result, looping until 43.0, then held
function windowScene(ctx, i, t) {
  const tl = Math.min(t, 43), b = (tl * 2) % 2;          // one loop per bar
  if (i === 0) jar(ctx, 0, 44, 0.16, { band: 1, lift: 40 + 30 * Math.sin(b * Math.PI), tilt: -0.25 });
  else if (i === 1) { pot(ctx, 0, 48, 0.17, { foam: -0.3, t: tl }); spoon(ctx, 20, -1, -0.05, 0.19);
    for (let j = 0; j < 2; j++) ink(ctx, spline([[-14 + j * 26, -16], [-4 + j * 26, -28 - 4 * Math.sin(b * Math.PI + j)], [-14 + j * 26, -42]], false, 6), 2.5, { seed: 330 + j, color: PAL.white }); }
  else if (i === 2) { can(ctx, 0, 40, 0.3, { frost: 1 }); sparkle(ctx, 26, -36, 10 + 6 * Math.sin(b * Math.PI), { fill: PAL.white }); sparkle(ctx, -28, 10, 7, { fill: PAL.white }); }
  else if (i === 3) { plane(ctx, rect(-60, -60, 120, 50), PAL.kraftL, { grain: 0.2 }); plane(ctx, rect(-60, -10, 120, 12), PAL.kraft, { grain: 0.2 });
    ink(ctx, spline([[-6, -50], [-4, -30], [0, -18], [2, 14], [-2, 50]], false, 6), 5, { seed: 333, color: PAL.plum, taper: false }); clip(ctx, 0, -6, 0.42); }
  else bread(ctx, 0, 0, 0.3, { flip: -1, bits: 1 });
}
function sceneFinal(ctx, t, s) {
  cardBase(ctx, t, true);
  cardTitles(ctx, t, 1, 1, 'f');
  for (let i = 0; i < 5; i++) {
    const y = ROW(i), tk = 40.5 + i * 0.5, kl = seg(t, tk, tk + 0.25);
    if (kl < 1) dashed(ctx, LP([280, y + 26], [850, y + 26]), 3, 12, 10, 0, tint(COL.ink, 0.45));
    if (kl > 0) { ctx.save(); ctx.beginPath(); ctx.rect(270, y - 50, 600 * eo(kl), 100); ctx.clip();
      const f = fit(ctx, TIPS[i].label, '600 {px}px Jost', 40, 580, 1, 28);
      text(ctx, f.lines[0], 282, y + 14, { font: f.font, fill: COL.ink }); ctx.restore();
      if (kl >= 1) rec('label' + i, TIPS[i].label, 282, y - 22, 282 + measure(ctx, f.lines[0], f.font), y + 26); }
    shape(ctx, rrect(884, y - 30, 60, 60, 10), { fill: PAL.white, line: 3.5, seed: 320 + i, grain: 0.1 });
    const kt = seg(t, tk, tk + 0.18);
    if (kt > 0) ink(ctx, [[890, y - 2], [910, y + 24], [956, y - 44]], 10, { color: COL.accent, seed: 340 + i, upto: kt, taper: true });
    if (i === 4 && t < 40.5) continue;           // window 5 arrives with the reverse iris
    star(ctx, MX, y, MR * 1.22, { n: 16, inner: 0.84, fill: PAL.white, off: [0, 0], rot: i * 0.2 });
    calloutDisc(ctx, MX, y, MR, 1, g => windowScene(g, i, t), tint(COL.grounds[i], 0.2), false);
    ink(ctx, ellipse(MX, y, MR, MR, 48), 5, { closed: true, seed: 350 + i });
    shape(ctx, ellipse(MX - 40, y - 40, 19, 19, 20), { fill: COL.ink, line: 0, seed: 360 + i, grain: 0.1, off: [0, 0] });
    text(ctx, String(i + 1), MX - 40, y - 31, { font: '26px Slab', fill: COL.paper, align: 'center' });
  }
}

// ------------------------------------------------------------------ TIP 1 (10–16): rubber band on the lid
const JAR1 = { x: 400, by: 1100, s: 1.15 };
function tip1State(u) {
  const tu = twos(u);
  return { band: tu >= 2.5 ? 1 : 0, stretch: ss(seg(tu, 2.0, 2.5)), turn: eo(seg(tu, 3.5, 3.9)), lift: ss(seg(tu, 3.8, 4.2)), tu };
}
function sceneTip1(ctx, t, s) {
  const u = t - s.t0, col = COL.grounds[0], st = tip1State(u), { x, by, s: js } = JAR1;
  bg(ctx, col);
  const c = { cx: 540, cy: 960, z: lerp(1, 1.04, ss(seg(u, 0, 6))) };
  ctx.save(); cam(ctx, c.cx, c.cy, c.z);
  plane(ctx, kidney(820, 1000, 260, -0.4), tint(col, 0.25), { grain: 0.2 });
  tablecloth(ctx, shade(col, 0.2), by);
  ink(ctx, [[-100, by], [1200, by + 2]], 4.5, { breaks: 0.25, seed: 6 });
  const lidY = by - 400 * js;
  jar(ctx, x, by, js, { band: st.band, phase: st.turn * 4, lift: st.lift * 34, tilt: -st.lift * 0.3 });
  arm(ctx, [-140, 1500], [80, 900], -0.08, 'open', 1, 2.1, -0.1);
  // right hand: holds the band (stretched loop), snaps it on, then grips and turns
  if (st.tu < 2.5) {
    const bw = 150 + st.stretch * 30, hy = lidY - 70 - st.stretch * 24;
    ink(ctx, ellipse(x, hy, bw * js * 0.9, 20, 40), 7, { closed: true, color: PAL.brownL, seed: 60 });
    arm(ctx, [1300, 760], [x + bw * js * 0.9 + 50, hy - 20], Math.PI + 0.25, 'grip', -1, 2.1, -0.1);
  } else if (st.tu < 2.8) {
    arm(ctx, [1300, 760], [x + 260, lidY - 100], Math.PI + 0.3, 'open', -1, 2.1, -0.1);
    for (let i = 0; i < 3; i++) ink(ctx, [[x - 150 + i * 150, lidY - 90], [x - 160 + i * 150, lidY - 120]], 4, { seed: 61 + i });
  } else {
    const a = Math.PI + 0.85 - st.turn * 0.5;
    arm(ctx, [1300, 700], [x + 190, lidY - 90 - st.lift * 30], a - 0.2, 'grip', -1, 2.1, -0.1);
  }
  ctx.restore();
  // call-out on the lid
  const CX = 790, CY = 650, R = 165;
  callout(ctx, t, s.t0 + 1.0, CX, CY, R, g => {
    plane(g, rect(-200, 30, 400, 200), '#D9EAE2', { grain: 0.2 });
    g.save(); g.translate(0, -st.lift * 40); g.rotate(-st.lift * 0.1);
    shape(g, rrect(-230, -60, 460, 110, 18), { fill: PAL.mustard, line: 5, seed: 70, grain: 0.3 });
    for (let i = 0; i < 9; i++) { const px = -220 + ((((i * 52 + st.turn * 4 * 52) % 468) + 468) % 468); ink(g, [[px, -48], [px, 38]], 5, { seed: 71 + i, color: PAL.mustardD, taper: false }); }
    if (st.band) shape(g, rrect(-236, -16, 472, 40, 12), { fill: PAL.brownL, line: 4, seed: 80, grain: 0.2 });
    else ink(g, ellipse(0, -110 - st.stretch * 20, 200 + st.stretch * 40, 22, 40), 10, { closed: true, color: PAL.brownL, seed: 81 });
    g.restore();
    if (st.tu >= 2.7) drawHand(g, 170, -150 - st.lift * 40, Math.PI * 0.62 - st.turn * 0.35, 'grip', -1, 3.2, PAL.white);
    if (st.turn > 0) arrow(g, [-120, -150], [110, -160], { u: st.turn, bend: -0.35, w: 6, head: 30, fill: COL.accent, seed: 82 });
  }, tint(col, 0.55), w2s(x + 60, lidY - 30, c));
  tag(ctx, t, s.t0 + 3.5, TIPS[0].tag, CX, CY + R + 30, 'tag0');
  return { focus: [CX, CY] };
}

// ------------------------------------------------------------------ TIP 2 (16–22): wooden spoon across the pot
const POT = { x: 520, by: 1080 };
function sceneTip2(ctx, t, s) {
  const u = t - s.t0, tu = twos(u), col = COL.grounds[1];
  bg(ctx, col);
  const c = { cx: 540, cy: 960, z: lerp(1, 1.05, ss(seg(u, 0, 6))) };
  ctx.save(); cam(ctx, c.cx, c.cy, c.z);
  for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) plane(ctx, rrect(40 + q * 170, 560 + r * 130, 150, 110, 10), tint(col, (r + q) % 2 ? 0.22 : 0.32), { grain: 0.15 });
  plane(ctx, rect(-200, POT.by, 1500, 60), PAL.inkSoft, { grain: 0.3 }); stoveFront(ctx, POT.by + 60);
  ink(ctx, [[-100, POT.by], [1200, POT.by + 2]], 4.5, { breaks: 0.25, seed: 7 });
  for (let j = 0; j < 7; j++) { const fx = POT.x - 150 + j * 50, fh = 22 + 10 * hash(Math.floor(tu * 12), j); shape(ctx, [[fx - 12, POT.by + 4], [fx, POT.by - fh + 30], [fx + 12, POT.by + 4]], { fill: PAL.tealL, line: 2.5, seed: 170 + j, grain: 0 }); }
  const foam = tu < 1.0 ? 0 : tu < 3.0 ? ss(seg(tu, 1.0, 2.5)) + (tu > 2.5 ? 0.06 * Math.sin(tu * 30) : 0) : lerp(1, -0.3, eo(seg(tu, 3.0, 3.6)));
  pot(ctx, POT.x, POT.by, 1, { foam, t: u });
  for (let j = 0; j < 3; j++) { const ph = (twos(u) * 0.6 + j * 0.33) % 1, sx = POT.x - 120 + j * 120;
    ink(ctx, spline([[sx, 790 - ph * 140], [sx + 24, 740 - ph * 140], [sx - 10, 690 - ph * 140], [sx + 14, 640 - ph * 140]], false, 6), 6, { seed: 180 + j, color: PAL.white, alpha: 0.8 * Math.sin(ph * Math.PI) }); }
  // the hand brings the spoon in from top right and lays it across the rim on 19.0 (u 3.0)
  const rimY = POT.by - 260, rest = [POT.x + 30, rimY - 22];
  const pre = ss(seg(tu, 2.0, 2.4)), down = eio(seg(tu, 2.5, 3.0)), away = ss(seg(tu, 3.25, 3.9));
  const sx = lerp(lerp(1300, 760, pre), rest[0], down), sy = lerp(lerp(640, 620, pre) - 30 * Math.sin(Math.PI * seg(tu, 2.4, 2.6)), rest[1], down);
  const sa = lerp(-0.3, -0.04, down);
  if (tu >= 2.0) spoon(ctx, sx - 150, sy, sa, 1.75);
  if (tu >= 2.0 && away < 1) { const wr = [sx + 380 * Math.cos(sa) + away * 500, sy + 380 * Math.sin(sa) - away * 500];
    arm(ctx, [wr[0] + 500, wr[1] - 300], wr, Math.PI + 0.9 - down * 0.3, away > 0 ? 'open' : 'grip', -1, 2.1, 0.1); }
  if (tu >= 3.0 && tu < 3.4) for (let i = 0; i < 3; i++) ink(ctx, [[POT.x - 260 + i * 260, rimY - 70], [POT.x - 270 + i * 260, rimY - 104]], 4, { seed: 190 + i });
  ctx.restore();
  tag(ctx, t, s.t0 + 3.0, TIPS[1].tag, 540, 540, 'tag1');
  const fp = w2s(POT.x, 840, c);
  medallionAt(ctx, t, s.t1 - 0.5, fp[0], fp[1], 2);
  return { focus: fp };
}

// ------------------------------------------------------------------ TIP 3 (22–28): wet towel, can, freezer
const FZ = { x0: 610, y0: 520, w: 400, h: 560 };
function freezer(ctx, door, t) {
  const { x0, y0, w, h } = FZ;
  shape(ctx, rrect(x0, y0, w, h, 26), { fill: PAL.white, line: 5, seed: 400, grain: 0.2 });
  if (door < 1) {
    shape(ctx, rrect(x0 + 24, y0 + 24, w - 48, h - 60, 14), { fill: PAL.blueD, line: 3, seed: 401, grain: 0.3 });
    [0.38, 0.68].forEach((k, i) => ink(ctx, [[x0 + 30, y0 + h * k], [x0 + w - 30, y0 + h * k]], 4, { seed: 402 + i, color: PAL.blueL, taper: false }));
    for (let j = 0; j < 6; j++) sparkle(ctx, x0 + 60 + j * 55, y0 + 60 + (j % 3) * 30, 9, { fill: PAL.white });
  }
  const dw = lerp(0.16 * w, w, door);
  if (door >= 0.5) {
    shape(ctx, rrect(x0 + w - dw, y0, dw, h, 26), { fill: '#FBF6EA', line: 5, seed: 405, grain: 0.2, shade: [{ pts: rect(x0 + w - dw, y0, dw, 40), color: PAL.chrome, alpha: 0.5 }] });
    shape(ctx, rrect(x0 + w - dw + 30, y0 + 120, 22, 200, 10), { fill: PAL.chrome, line: 3.5, seed: 406, grain: 0.1 });
  } else {
    shape(ctx, [[x0 + w, y0], [x0 + w + dw, y0 - 40], [x0 + w + dw, y0 + h + 30], [x0 + w, y0 + h]], { fill: '#FBF6EA', line: 5, seed: 407, grain: 0.2 });
  }
}
function sceneTip3(ctx, t, s) {
  const u = t - s.t0, tu = twos(u), col = COL.grounds[2];
  bg(ctx, col);
  const c = { cx: 540, cy: 960, z: 1 };
  ctx.save(); cam(ctx, c.cx, c.cy, c.z);
  plane(ctx, kidney(240, 1000, 230, 0.6), tint(col, 0.25), { grain: 0.2 });
  cabinets(ctx, col, 1080);
  ink(ctx, [[-100, 1080], [1200, 1082]], 4.5, { breaks: 0.25, seed: 8 });
  const towel = ss(seg(tu, 0.8, 1.6)), into = eio(seg(tu, 1.6, 1.95)), back_ = eo(seg(tu, 5.0, 5.4));
  const door = tu < 1.9 ? 0 : tu < 2.0 ? 0.6 : tu < 5.0 ? 1 : tu < 5.1 ? 0.4 : 0;
  const cx = tu < 5.0 ? lerp(300, 810, into) : lerp(810, 300, back_);
  const hidden = tu >= 1.96 && tu < 5.0;
  const ang = -Math.PI / 2 + TAU * 3 * ss(seg(tu, 3.5, 5.0));
  freezer(ctx, door, u);
  timerDial(ctx, 840, 470, 40, ang);
  if (!hidden) can(ctx, cx, 1080, 1.0, { towel: tu < 5 ? towel : 1, frost: tu >= 5 ? 1 : 0, t: u });
  if (tu >= 5.2) for (let i = 0; i < 4; i++) { const k = pop(t, s.t0 + 5.2 + i * 0.12, 0.3); sparkle(ctx, cx + [-110, 100, -80, 120][i], 1080 - [220, 260, 60, 120][i], 22 * k, { fill: PAL.white }); }
  if (tu >= 0.6 && tu < 2.2) { const wr = tu < 1.6 ? [lerp(80, 190, towel), 950] : [cx - 120, 950]; arm(ctx, [-160, 1300], wr, 0, 'flat', 1, 2.0, 0.05); }
  ctx.restore();
  const CX = 300, CY = 640, R = 150;
  callout(ctx, t, s.t0 + 3.3, CX, CY, R, g => { timerDial(g, 0, 0, 120, ang, 410); if (tu >= 3.5 && tu < 5.0) for (let i = 0; i < 3; i++) ink(g, [[124 + i * 6, -60 + i * 60], [150 + i * 6, -70 + i * 60]], 5, { seed: 420 + i }); },
    tint(col, 0.5), w2s(800, 470, c));
  tag(ctx, t, s.t0 + 3.5, TIPS[2].tag, CX, CY + R + 30, 'tag2');
  return { focus: [cx, 940] };
}

// ------------------------------------------------------------------ TIP 4 (28–34): binder clips on the desk edge
const CL = [330, 540, 750], EDGE = 868;
function cablePath(i, tu) {
  const x = CL[i], snap = 2.5 + i * 0.5;
  if (tu >= snap + 0.1) return [[x - 10, 650], [x - 4, 760], [x, EDGE - 64], [x + 4, EDGE - 20], [x + 8, EDGE + 60], [x + 2, 1010]];
  const fall = ss(seg(tu, 0.2 + i * 0.18, 1.0 + i * 0.18)), end = lerp(820, 1300, fall);
  return fall < 0.3 ? [[x - 10, 650], [x - 6, 740], [x, end]] : [[x - 10, 650], [x - 6, 760], [x, EDGE - 6], [x + 4, EDGE + 40], [x - 6, end]];
}
function sceneTip4(ctx, t, s) {
  const u = t - s.t0, tu = twos(u), col = COL.grounds[3];
  bg(ctx, col);
  const tilt = ss(seg(u, 2.0, 2.5));
  const c = { cx: 540, cy: lerp(880, 980, tilt), z: lerp(1, 1.08, tilt) };
  ctx.save(); cam(ctx, c.cx, c.cy, c.z);
  plane(ctx, rect(-200, 640, 1500, EDGE - 640), PAL.kraftL, { grain: 0.3 });
  plane(ctx, rect(-200, EDGE, 1500, 46), PAL.kraft, { grain: 0.3 });
  plane(ctx, rect(-200, EDGE + 46, 1500, 1200), shade(col, 0.35), { grain: 0.3 }); drawers(ctx, col, EDGE + 46);
  ink(ctx, [[-100, 640], [1200, 642]], 4, { seed: 9, breaks: 0.3 }); ink(ctx, [[-100, EDGE], [1200, EDGE + 2]], 4.5, { seed: 10 }); ink(ctx, [[-100, EDGE + 46], [1200, EDGE + 47]], 4, { seed: 11 });
  // a lamp on the desk (mid-century cone shade)
  shape(ctx, [[880, 470], [990, 470], [1040, 600], [830, 600]], { fill: PAL.mustard, line: 4, seed: 12, grain: 0.3 });
  ink(ctx, [[935, 600], [935, 760]], 6, { seed: 13 }); shape(ctx, ellipse(935, 770, 60, 14, 30), { fill: COL.ink, line: 0, seed: 14, grain: 0.1 });
  const cols = [COL.ink, PAL.plum, PAL.tealDD];
  for (let i = 0; i < 3; i++) {
    const P = spline(cablePath(i, tu), false, 8);
    ink(ctx, P, 12, { color: cols[i], seed: 500 + i, taper: false, wob: 0.1 });
    const e = P[P.length - 1]; shape(ctx, rrect(e[0] - 12, e[1] - 6, 24, 36, 5), { fill: PAL.chrome, line: 3, seed: 510 + i, grain: 0.1 });
  }
  for (let i = 0; i < 3; i++) if (tu >= 2.5 + i * 0.5) clip(ctx, CL[i], EDGE, 1.3, 0);
  // the hand: points at the edge (1.6–2.5), then carries a clip to each spot
  if (tu >= 1.6) {
    const k = Math.min(2, Math.floor((tu - 2.0) / 0.5)), carry = tu >= 2.0 && tu < 3.5;
    const tx = carry ? CL[Math.max(0, k)] : tu < 2.0 ? 400 : CL[2] + 120;
    const wr = carry ? [tx + 70, EDGE - 150] : [tx + 110, EDGE - 120];
    if (carry && tu < 2.5 + Math.max(0, k) * 0.5) clip(ctx, tx, EDGE - 90, 1.3, 1);
    arm(ctx, [1300, 300], wr, Math.PI - 0.6, carry ? 'grip' : 'point', -1, 2.0, 0.08);
  }
  for (let i = 0; i < 3; i++) { const sk = 2.5 + i * 0.5; if (tu >= sk && tu < sk + 0.25) for (let j = 0; j < 3; j++) ink(ctx, [[CL[i] - 70 + j * 70, EDGE - 110], [CL[i] - 80 + j * 80, EDGE - 140]], 4, { seed: 520 + j }); }
  ctx.restore();
  tag(ctx, t, s.t0 + 3.5, TIPS[3].tag, 540, 520, 'tag3');
  const fp = w2s(CL[1], EDGE - 20, c);
  medallionAt(ctx, t, s.t1 - 0.5, fp[0], fp[1], 4);
  return { focus: fp };
}

// ------------------------------------------------------------------ TIP 5 (34–40): bread on broken glass (top view)
function sceneTip5(ctx, t, s, callOnly) {
  const u = t - s.t0, still = u >= 2.5 && u < 3.0, tu = still ? 2.5 : twos(u), col = COL.grounds[4];
  const enter = eo(seg(tu, 0.4, 1.6)), press = seg(tu, 3.0, 3.15), lift = eio(seg(tu, 3.4, 4.0)), flip = Math.cos(Math.PI * seg(tu, 3.6, 3.9));
  const bx = lerp(lerp(1300, 470, enter), 640, lift), by = lerp(880, 720, lift), bs = (1 - 0.07 * press * (1 - lift)) * 1.25;
  const CX = 790, CY = 640, R = 150;
  const inner = g => {
    if (tu < 3.6) { plane(g, rect(-200, -200, 400, 400), tint(col, 0.3), { grain: 0.2 });
      ink(g, [[-200, 40], [200, 30]], 3, { seed: 600, color: shade(col, 0.3) });
      [[-50, -30, 46, 0.4], [60, 40, 38, 2.1], [-20, 70, 26, 4.0], [70, -60, 30, 1.2]].forEach(([x, y, r, a], j) => shard(g, x, y, r, a, j, tu < 3.0 ? 0.5 + 0.5 * hash(Math.floor(tu * 12), j) : 0)); }
    else { g.save(); g.scale(Math.abs(flip) < 0.05 ? 0.05 : 1, 1); bread(g, 0, 0, 1.6, { flip: -1, bits: 1 }); g.restore(); }
  };
  if (callOnly) return inner;
  bg(ctx, col);
  const c = { cx: 540, cy: 960, z: lerp(1, 1.04, ss(seg(u, 0, 2.5))) };
  ctx.save(); cam(ctx, c.cx, c.cy, c.z);
  for (let r = -1; r < 14; r++) for (let q = -1; q < 9; q++) plane(ctx, rect(q * 135, r * 135, 135, 135), (r + q) % 2 ? tint(col, 0.3) : col, { grain: 0.15 });
  for (let r = 0; r < 15; r++) ink(ctx, [[-100, r * 135], [1200, r * 135]], 2, { seed: 610 + r, color: shade(col, 0.25), taper: false, wob: 0.05 });
  for (let q = 0; q < 9; q++) ink(ctx, [[q * 135, -100], [q * 135, 2000]], 2, { seed: 630 + q, color: shade(col, 0.25), taper: false, wob: 0.05 });
  if (tu < 3.4) SHARDS.forEach((sh, j) => shard(ctx, sh.x, sh.y, sh.r, sh.a, j, tu < 2.5 ? Math.max(0, hash(Math.floor(tu * 12), j) - 0.6) * 2.5 : 0));
  if (enter > 0) {
    const hov = tu < 3.0 ? 1 : lift;
    ctx.save(); ctx.globalAlpha = 0.22; shape(ctx, spline(BREAD.map(([a, b]) => [bx + a * bs + 34 * hov + 8, by + b * bs + 44 * hov + 8]), true, 6), { fill: COL.ink, line: 0, grain: 0, off: [0, 0] }); ctx.restore();
    bread(ctx, bx, by, bs, { flip, bits: 1 });
    const wr = [bx + 150 * bs * Math.abs(flip) + 60, by - 40];
    arm(ctx, [1300, 300], wr, Math.PI + 0.25, 'grip', -1, 2.0, 0.08);
    if (press > 0 && lift === 0) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.6; ink(ctx, [[bx + Math.cos(a) * 190, by + Math.sin(a) * 190], [bx + Math.cos(a) * 225, by + Math.sin(a) * 225]], 5, { seed: 650 + i }); }
  }
  ctx.restore();
  callout(ctx, t, s.t0 + 1.0, CX, CY, R, inner, tint(col, 0.5), tu < 3.4 ? w2s(SHARDS[3].x, SHARDS[3].y, c) : w2s(bx, by, c));
  tag(ctx, t, s.t0 + 3.0, TIPS[4].tag, CX, CY + R + 30, 'tag4');
  return { focus: [CX, CY], inner };
}

// ------------------------------------------------------------------ renderer + transitions
const TIPFN = [sceneTip1, sceneTip2, sceneTip3, sceneTip4, sceneTip5];
function drawSection(ctx, t, s) {
  ctx.save(); let r;
  if (s.kind === 'hook') r = sceneHook(ctx, t, s);
  else if (s.kind === 'card') r = sceneCard(ctx, t, s);
  else if (s.kind === 'tip') { r = TIPFN[s.i](ctx, t, s); stepHeader(ctx, t, s); }
  else r = sceneFinal(ctx, t, s);
  ctx.restore();
  return r || {};
}
function frame(ctx, t) {
  const idx = S.indexOf(section(t)), s = S[idx], nx = S[idx + 1], pv = S[idx - 1];
  const IR0 = 0.25, IR1 = 0.2;
  const irisOut = nx && nx.in === 'iris' && t >= nx.t0 - IR0 ? nx : null;
  const irisIn = s.in === 'iris' && t < s.t0 + IR1 ? s : null;
  if (irisOut || irisIn) {
    const inc = irisOut || irisIn, prev = S[S.indexOf(inc) - 1];
    const k = eio(seg(t, inc.t0 - IR0, inc.t0 + IR1));
    const keep = REC; REC = null;
    const f = drawSection(ctx, Math.min(t, inc.t0 - 1e-3), prev).focus || [W / 2, H / 2];
    const cx = lerp(f[0], W / 2, k), cy = lerp(f[1], H / 2, k), r = lerp(prev.kind === 'card' ? MR : 96, 1250, k * k);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip(); drawSection(ctx, Math.max(t, inc.t0 + 1e-3), inc); ctx.restore();
    ink(ctx, ellipse(cx, cy, r, r, 90), 7, { closed: true, seed: 960 });
    REC = keep; return;
  }
  const wipe = { wipeUp: 0.3, wipeR: 0.3, wipeL: 0.3 }[s.in];
  if (wipe && t < s.t0 + wipe) {
    const k = eio(seg(t, s.t0, s.t0 + wipe)), keep = REC; REC = null;
    drawSection(ctx, pv.t1 - 1e-3, pv);
    ctx.save(); ctx.beginPath();
    if (s.in === 'wipeUp') ctx.rect(0, H * (1 - k), W, H); else if (s.in === 'wipeR') ctx.rect(W * (1 - k), 0, W, H); else ctx.rect(0, 0, W * k, H);
    ctx.clip(); drawSection(ctx, t, s); ctx.restore();
    if (s.in === 'wipeUp') ink(ctx, [[-10, H * (1 - k)], [W + 10, H * (1 - k)]], 7, { seed: 963 });
    else { const x = s.in === 'wipeR' ? W * (1 - k) : W * k; ink(ctx, [[x, -10], [x, H + 10]], 7, { seed: 962 }); }
    REC = keep; return;
  }
  if (s.in === 'reverse' && t < s.t0 + 0.5) {
    // the tip-5 call-out circle travels and shrinks into medallion 5 on the card
    const keep = REC; REC = null;
    drawSection(ctx, t, s);
    const k = eio(seg(t, s.t0, s.t0 + 0.5)), cx = lerp(790, MX, k), cy = lerp(640, ROW(4), k), r = lerp(150, MR, k);
    const inner = sceneTip5(ctx, pv.t1 - 1e-3, pv, true);
    calloutDisc(ctx, cx, cy, r, r / 150, inner, tint(COL.grounds[4], 0.5), true);
    REC = keep; return;
  }
  drawSection(ctx, t, s);
}
export function renderFilm(ctx, t, Q) {
  setClock(t);
  ctx.save(); frame(ctx, t); ctx.restore();
  paperFinish(ctx, W, H, 1);
  if (!(Q && Q.has('nosubs'))) subtitle(ctx, t);
}
export function texts(ctx, t) {
  REC = []; setClock(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.save(); frame(ctx, t); ctx.restore();
  const out = REC; REC = null; return out;
}

// ------------------------------------------------------------------ sound events (the same times drive the pictures)
function buildEvents() {
  EVS = [];
  V.forEach(v => ev(v.t, 'vo', { id: v.id }));
  // hook
  [0.9, 2.3].forEach((x, i) => { ev(x, 'squeak', { pan: 0.3, n: i }); ev(x + 0.05, 'glass_creak', { pan: 0.2 }); });
  ev(1.4, 'slip', { pan: 0.4 }); ev(2.8, 'slip', { pan: 0.4 }); ev(2.6, 'pop', { gain: 0.5 });
  // card
  ev(4.0, 'paper_swish', {}); ev(5.0, 'pen_write', { dur: 0.6 }); ev(6.0, 'wood_block', {});
  for (let i = 0; i < 5; i++) ev(7.0 + i * 0.5, 'stamp', { n: i });
  S.forEach(s => {
    if (s.in === 'iris') ev(s.t0 - 0.25, 'iris', { dur: 0.45 });
    if (s.in === 'wipeR' || s.in === 'wipeL') ev(s.t0, 'paper_swish', { pan: s.in === 'wipeR' ? 0.5 : -0.5 });
    if (s.kind === 'tip') ev(s.t0 + 0.1, 'slide', { gain: 0.5 });
  });
  // tip 1
  ev(11.0, 'pop', { gain: 0.5 }); ev(12.0, 'stretch', { dur: 0.5 }); ev(12.5, 'snap', {}); ev(13.5, 'lid_twist', {}); ev(13.8, 'lid_pop', {}); ev(13.5, 'pop', { gain: 0.6 });
  // tip 2
  ev(16.0, 'simmer', { dur: 6.0 }); ev(17.0, 'boil_rise', { dur: 2.0 }); ev(18.4, 'whoosh', { dur: 0.3, gain: 0.4 }); ev(19.0, 'wood_tap', {}); ev(19.0, 'settle', { dur: 0.8 }); ev(19.0, 'pop', { gain: 0.6 });
  ev(21.5, 'stamp', { gain: 0.7 });
  // tip 3
  ev(22.0, 'freezer_hum', { dur: 6.0 }); ev(22.8, 'wet_slap', {}); ev(23.6, 'scrape', { dur: 0.35 }); ev(24.0, 'door_thunk', {});
  ev(25.3, 'pop', { gain: 0.5 }); ev(25.5, 'timer_run', { dur: 1.5 }); ev(25.5, 'pop', { gain: 0.6 }); ev(27.0, 'ding', {}); ev(27.0, 'door_open', {}); ev(27.2, 'shimmer', {});
  // tip 4
  ev(28.4, 'cable_slide', { dur: 0.9 }); ev(29.6, 'whoosh', { dur: 0.25, gain: 0.3 }); [30.5, 31.0, 31.5].forEach((x, i) => ev(x, 'clip_snap', { n: i, pan: -0.4 + 0.4 * i })); ev(31.5, 'pop', { gain: 0.6 });
  ev(33.5, 'stamp', { gain: 0.7 });
  // tip 5
  ev(34.0, 'tinkle', { gain: 0.6 }); ev(34.4, 'whoosh', { dur: 0.6, gain: 0.35 }); ev(35.0, 'pop', { gain: 0.5 });
  ev(37.0, 'bread_press', {}); ev(37.0, 'pop', { gain: 0.6 }); ev(37.4, 'tinkle', { gain: 0.35 }); ev(37.6, 'flip', {});
  // final
  ev(40.0, 'iris', { dur: 0.5 });
  for (let i = 0; i < 5; i++) ev(40.5 + i * 0.5, 'tick', { n: i });
  EVS.sort((a, b) => a.t - b.t);
}
