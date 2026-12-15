// Five spreads: bedroom, sunlight, air, sunset, bedroom again. Page art + pop-up pieces + the parts the mechanisms move
import * as THREE from 'three';
import * as A from './art.js';
import * as Pr from './props.js';
import { cv, paperFill, GRAIN, INK } from './paper.js';
import { mulberry, seg, back, ss, TAU } from './lib.js';
import { BW, BD } from './book.js';
import { cutMesh, thread } from './cutmesh.js';
import { TURNS, CLOSE } from './story.js';

const PW = 2048, PH = Math.round(2048 * BD / BW);
const gx = xm => (xm / BW + .5) * PW, gz = zm => zm / BD * PH, sy = ym => (1 - ym / BD) * PH;

// when each spread's pieces stand up / fold away
export const RISE = [-9, TURNS[0][1] - .5, TURNS[1][1] - .5, TURNS[2][1] - .5, TURNS[3][1] - .5];
export const FOLD = [TURNS[0][0], TURNS[1][0], TURNS[2][0], TURNS[3][0], CLOSE[0] - .55];

function page(fn, seed) { const c = cv(PW, PH), x = c.getContext('2d'); fn(x); x.save(); x.globalAlpha = .7; x.fillStyle = x.createPattern(GRAIN, 'repeat'); x.fillRect(0, 0, PW, PH); x.restore(); return c; }
function grad(x, stops, h = PH) { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, PW, PH); }
function dots(x, seed, n, cols, r0 = 5, r1 = 11, y0 = 0, y1 = PH) { const R = mulberry(seed); for (let i = 0; i < n; i++) { x.beginPath(); x.arc(R() * PW, y0 + R() * (y1 - y0), r0 + R() * (r1 - r0), 0, TAU); x.fillStyle = cols[(R() * cols.length) | 0]; x.fill(); } }
function stars(x, seed, n, col, y1 = PH) { const R = mulberry(seed); x.fillStyle = col; for (let i = 0; i < n; i++) { const px = R() * PW, py = R() * y1, r = 8 + R() * 10; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k / 10 * TAU, rr = k % 2 ? r * .42 : r; x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } x.fill(); } }

export function pages() {
  const P = {};
  // bedroom wall: lilac wallpaper, skirting board
  P.sky0 = page(x => {
    grad(x, [[0, '#b9a2e3'], [1, '#d9cbf2']]);
    x.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 22; i++) x.fillRect(i * PW / 22, 0, PW / 44, PH);
    stars(x, 3, 40, 'rgba(255,240,180,.55)', PH * .8);
    x.fillStyle = '#f4e6c8'; x.fillRect(0, sy(.025), PW, PH); x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, sy(.025), PW, 8);
    // a framed picture (a cloud)
    x.save(); x.translate(gx(.11), sy(.215)); x.fillStyle = '#fffaf0'; x.strokeStyle = INK; x.lineWidth = 8; x.fillRect(-90, -70, 180, 140); x.strokeRect(-90, -70, 180, 140); x.fillStyle = '#9fd6f5'; x.fillRect(-70, -50, 140, 100); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-10, 10, 50, 26, 0, 0, TAU); x.ellipse(25, -5, 34, 24, 0, 0, TAU); x.fill(); x.restore();
  }, 1);
  P.ground0 = page(x => {
    grad(x, [[0, '#cf9a68'], [1, '#e0b07e']]);
    x.strokeStyle = 'rgba(110,70,40,.35)'; x.lineWidth = 5; for (let i = 1; i < 9; i++) { x.beginPath(); x.moveTo(0, PH * i / 9); x.lineTo(PW, PH * i / 9); x.stroke(); }
    const R = mulberry(4); for (let i = 0; i < 30; i++) { const py = PH * ((R() * 9) | 0) / 9, px = R() * PW; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py + PH / 9); x.stroke(); }
    // round rug
    const cx = gx(0), cz = gz(.175);
    for (const [r, c] of [[560, '#3fb6a8'], [470, '#fff3dc'], [390, '#f291ad'], [300, '#fff3dc'], [220, '#ffd23f']]) { x.beginPath(); x.ellipse(cx, cz, r, r * .62, 0, 0, TAU); x.fillStyle = c; x.fill(); }
    x.beginPath(); x.ellipse(cx, cz, 560, 560 * .62, 0, 0, TAU); x.lineWidth = 8; x.strokeStyle = INK; x.stroke();
  }, 2);
  // sunlight spread: warm gold with painted rays
  P.sky1 = page(x => {
    grad(x, [[0, '#ffbe3d'], [.6, '#ffdb7a'], [1, '#fff1c4']]);
    x.save(); x.translate(gx(-.13), sy(.19)); for (let i = 0; i < 18; i++) { x.rotate(TAU / 18); x.beginPath(); x.moveTo(0, 0); x.lineTo(2600, -160); x.lineTo(2600, 160); x.closePath(); x.fillStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(255,170,40,.10)'; x.fill(); } x.restore();
    dots(x, 11, 50, ['rgba(255,255,255,.6)'], 4, 9);
  }, 3);
  P.ground1 = page(x => { grad(x, [[0, '#f0b54a'], [1, '#f7cd72']]); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 30; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(gx(-.13), 0); x.lineTo(i * PW / 11, PH); x.stroke(); } dots(x, 12, 90, ['#fff6d8', '#ffe066'], 4, 9); }, 4);
  // air spread: pale "empty" sky (the slats flip it to blue)
  P.sky2 = page(x => { grad(x, [[0, '#eef3f6'], [1, '#f7f6ee']]); }, 5);
  P.sky2blue = page(x => {
    grad(x, [[0, '#2f8fdc'], [.6, '#6cbdf0'], [1, '#bfe6fa']]);
    x.fillStyle = 'rgba(255,255,255,.85)'; const R = mulberry(9);
    for (let i = 0; i < 5; i++) { const cx = PW * (.08 + i * .21), cy = PH * (.18 + R() * .25), s = .8 + R() * .6; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + (k - 2) * 50 * s, cy - Math.sin(k / 4 * Math.PI) * 30 * s, 52 * s, 34 * s, 0, 0, TAU); x.fill(); } }
  }, 6);
  P.ground2 = page(x => { grad(x, [[0, '#9fd57a'], [1, '#b5e39a']]); dots(x, 14, 160, ['#ffffff', '#ffe066', '#ff9ec1'], 5, 10); }, 7);
  // sunset spread
  P.sky3 = page(x => {
    grad(x, [[0, '#6a4fb0'], [.45, '#e86f8f'], [.78, '#ff9a5a'], [1, '#ffd27a']]);
    stars(x, 21, 14, 'rgba(255,248,220,.7)', PH * .25);
  }, 8);
  P.ground3 = page(x => { grad(x, [[0, '#8f5a7a'], [1, '#c77f62']]); x.strokeStyle = 'rgba(255,200,150,.18)'; x.lineWidth = 18; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(0, PH * i / 8); x.lineTo(PW, PH * i / 8 + 40); x.stroke(); } dots(x, 15, 70, ['rgba(255,220,180,.5)'], 4, 8); }, 9);
  return P;
}

// ---------- Pop-up pieces ----------
function popper(list, spread, parent, item, x, y, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const m = cutMesh(item, o); if (o.flip) m.scale.x = -1;
  g.add(m); parent.add(g);
  const rec = { g, m, spread, d: o.d ?? (.3 - z) * 1.0, dir: o.dir ?? (z > .15 ? -1 : 1), sway: o.sway || 0, ph: o.ph ?? x * 40, pop: o.pop !== false, extra: o.extra || 0 };
  list.push(rec); return rec;
}
export function riseOf(r, t) {
  const t0 = RISE[r.spread] + r.d, tf = FOLD[r.spread] + (.3 - r.g.position.z) * .4 + r.extra;
  const up = r.pop ? back(seg(t, t0, t0 + .5), 1.7) : (t >= t0 ? 1 : 0);
  const dn = 1 - ss(seg(t, tf, tf + .35));
  return Math.min(up, dn);
}
// a piece hanging on a thread from the top of the backdrop (drops in on a spring)
function hanger(list, spread, parent, item, x, y, z, o = {}) {
  const g = new THREE.Group(); const m = cutMesh(item); g.add(m);
  const th = thread(.32 - y); th.position.set(0, item.h * (1 - item.ay) * .6, -.0005); g.add(th);
  g.position.set(x, y, z); parent.add(g);
  const rec = { g, m, spread, y, d: o.d ?? 0, ph: x * 37 + z * 50, hang: true };
  list.push(rec); return rec;
}

function bedroom(L, s, S, ex) {
  const k = {};
  popper(L, s, S, Pr.bed(.15), -.14, 0, .03);
  popper(L, s, S, Pr.shelf(.085), .165, 0, .02);
  k.win = popper(L, s, S, Pr.windowCard(.11), -.025, .095, .006, { d: .05 });
  popper(L, s, S, Pr.plant(.06), .2, 0, .09);
  popper(L, s, S, Pr.books(.045), -.185, 0, .21);
  popper(L, s, S, Pr.rocket(.05), .155, 0, .23);
  popper(L, s, S, A.star(.008), .07, .24, .01, { d: .3 });
  return k;
}

export function buildSets(book) {
  const L = [], H = [], S = book.stage, ex = {};
  // 0 and 4: the bedroom
  ex.bed0 = bedroom(L, 0, S, ex); ex.bed4 = bedroom(L, 4, S, ex);

  // 1: sunlight
  popper(L, 1, S, A.cloud(.11, 4), -.15, .04, .012, { d: .1 });          // cloud bank the sun rises from
  ex.sun1 = popper(L, 1, S, Pr.sunDisc(.026), -.135, .19, .008, { pop: false });
  popper(L, 1, S, A.cloud(.13, 5, '#fff7e6'), -.13, -.004, .016, { d: .12 });
  ex.tab1 = popper(L, 1, S, Pr.pullTab(.05), -.215, .08, .005, { pop: false });
  ex.prism = popper(L, 1, S, Pr.prism(.085), .035, 0, .04);
  // beam from the sun to the prism's left face, then the spectrum fanning out of its right face
  const b0 = [-.12, .172], b1 = [.016, .048];
  ex.beam = popper(L, 1, S, Pr.strip(Math.hypot(b1[0] - b0[0], b1[1] - b0[1]), .013, '#fffdf2'), b0[0], b0[1], .041, { pop: false });
  ex.beam.m.rotation.z = Math.atan2(b1[1] - b0[1], b1[0] - b0[0]);
  ex.spec = Pr.SPEC.map((c, i) => { const r = popper(L, 1, S, Pr.strip(.22, .0075, c), .052, .04 + (3 - i) * .0012, .0415 + i * .0004, { pop: false }); r.m.rotation.z = (8 - i * 5) * Math.PI / 180; return r; });
  for (const [x, z] of [[-.2, .24], [.21, .26], [-.05, .27]]) popper(L, 1, S, A.flower(.018, '#fff6d8', Math.round(x * 100)), x, 0, z, { sway: .06 });

  // 2: air (molecules hang on threads; light strips; slats flip the sky blue)
  popper(L, 2, S, Pr.hillBand(.44, .05, '#8fd06e', '#6fb553', 3), 0, 0, .012);
  popper(L, 2, S, A.lolliTree(.06, '#5cbf4a', '#3f9934', 21), -.17, 0, .03, { sway: .03 });
  popper(L, 2, S, A.lolliTree(.05, '#6fcc55', '#4ea93e', 22), .18, 0, .035, { sway: .03 });
  ex.mols = [];
  const R = mulberry(77), MP = [[-.17, .2, .05], [-.11, .14, .09], [-.05, .22, .04], [.0, .12, .07], [.05, .19, .1], [.11, .15, .05], [.16, .22, .08], [.19, .11, .06], [-.19, .1, .07], [-.07, .08, .11], [.08, .25, .06], [-.13, .25, .08], [.13, .07, .1], [.02, .27, .05]];
  for (const [x, y, z] of MP) ex.mols.push(hanger(H, 2, S, Pr.molecule(.0055 + R() * .002, Math.round(x * 1000)), x, y, z, { d: R() * .6 }));
  ex.straight = ['#e8413a', '#ffd23f'].map((c, i) => { const r = popper(L, 2, S, Pr.strip(.46, .008, c), -.23, [.165, .135][i], .062 + i * .001, { pop: false }); return r; });
  // zigzags: blue and violet bounce from molecule to molecule
  ex.zig = [];
  const ZP = [[[-.23, .18], MP[0], MP[1], MP[3], MP[4], MP[6], [.23, .3]], [[-.23, .12], MP[8], MP[9], MP[3], MP[5], MP[7], [.23, .02]]];
  ZP.forEach((pts, j) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const r = popper(L, 2, S, Pr.strip(len, .0065, ['#3d9be0', '#8b4fd1'][j]), a[0], a[1], .058 + j * .001 + i * .0003, { pop: false }); r.m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); r.seg = i; r.col = j; ex.zig.push(r); } });
  // 3: sunset
  ex.sun3 = popper(L, 3, S, Pr.sunDisc(.026, '#ffb347', '#ff7a3a', '#ff9a3a'), -.105, .15, .006, { pop: false });
  ex.tab3 = popper(L, 3, S, Pr.pullTab(.05), -.215, .2, .004, { pop: false });
  popper(L, 3, S, Pr.hillBand(.44, .06, '#7a4f9a', '#5e3a7e', 8), 0, 0, .014);
  popper(L, 3, S, Pr.hillBand(.44, .035, '#9a5f8f', '#7e4473', 9), 0, 0, .04);
  popper(L, 3, S, Pr.cottage(.045), .17, 0, .05);
  popper(L, 3, S, A.pine(.06, '#5e3a6e', '#4a2c58', 31), -.06, 0, .05, { sway: .02 });
  ex.path = [];
  const PP = [[-.095, .035], [-.06, .038], [-.025, .036], [.01, .035], [.04, .033], [.07, .03]], PC = ['#fffbea', '#fff0b0', '#ffd77a', '#ffb347', '#ff8a3a', '#f0553a'];
  for (let i = 0; i < PP.length - 1; i++) { const a = PP[i], b = PP[i + 1]; const r = popper(L, 3, S, Pr.strip(Math.hypot(b[0] - a[0], b[1] - a[1]) + .004, .011, PC[i + 1]), a[0], a[1], .1, { pop: false }); r.m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); ex.path.push(r); }
  ex.mols3 = [];
  for (let i = 0; i < 9; i++) ex.mols3.push(popper(L, 3, S, Pr.molecule(.0045, 300 + i), -.1 + i * .022, .05 + (i % 3) * .016, .095 + (i % 2) * .012, { pop: false, d: .3 + i * .05 }));
  return { L, H, ex, PP };
}

// flipping sky panel for the air spread (pale front, blue back)
export function buildSlats(book, paleTex, blueTex) {
  const n = 5, w = (BW - .006) / n, h = BD - .03, out = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(); g.position.set(-BW / 2 + .003 + w * (i + .5), .03 + h / 2, .004);
    const mk = (tex, side, flipU) => {
      const geo = new THREE.PlaneGeometry(w, h); const uv = geo.attributes.uv;
      for (let k = 0; k < uv.count; k++) { const u = uv.getX(k), v = uv.getY(k); uv.setXY(k, (i + (flipU ? 1 - u : u)) / n, (.03 + v * h) / BD); }
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: .9, side })); m.receiveShadow = true; m.castShadow = true; return m;
    };
    g.add(mk(paleTex, THREE.FrontSide, false)); g.add(mk(blueTex, THREE.BackSide, true));
    book.sky.add(g); out.push(g);
  }
  return out;
}

export function updatePops(L, t) {
  for (const r of L) {
    const k = riseOf(r, t);
    r.g.visible = k > .002;
    if (!r.g.visible) continue;
    r.g.rotation.x = r.dir * (Math.PI / 2) * (1 - k);
    if (r.sway) r.m.rotation.z = Math.sin(t * 1.6 + r.ph) * r.sway * k;
  }
}
export function updateHangers(H, t) {
  for (const r of H) {
    const t0 = RISE[r.spread] + .3 + r.d, tf = FOLD[r.spread];
    r.g.visible = t > t0 && t < tf + .5;
    if (!r.g.visible) continue;
    r.g.position.y = r.y + (1 - Math.min(1, spring(t - t0))) * .25 + Math.sin(t * 1.3 + r.ph) * .0015 + ss(seg(t, tf, tf + .45)) * .3;
    r.m.rotation.z = Math.sin(t * 1.1 + r.ph) * .08;
  }
}
const spring = (t, k = 4, z = .42) => { t = Math.max(0, t); return 1 - Math.exp(-z * k * t) * Math.cos(k * Math.sqrt(1 - z * z) * t * 1.6); };
