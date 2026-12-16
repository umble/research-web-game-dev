// The real-world kids, flat 2D cartoon (soft shading, darker same-hue outlines, big brown eyes).
// drawKid2d(x, who, p, X, Y, S): feet centre at (X, Y), scale S (1 = about 1000 px tall).
// p = { back, flip (0..1 turn squash), hipsHands, point, chin, cheer, walk, stride, tilt, look:[lx,ly], eyes, mouth, blink, armL, armR }
const TAU = Math.PI * 2;
const C = {
  skin: '#ffd9bf', skinS: '#f6bf9e', cheek: 'rgba(255,120,130,.42)', hair: '#3b2416', hairHi: '#5a3826',
  eye: '#5a321c', pupil: '#1d110a', mouth: '#9e3a3a', tongue: '#ff8a8a', nose: '#f2a283',
  red: '#e8352b', orange: '#ff7a3c', white: '#fffaf3', sock: '#fbfaf6', shoeR: '#e23a2e',
  tee: '#ffd93b', teeDot: '#fff08a', collar: '#e8352b', jeans: '#3f72c8', cuff: '#7aa4e6', sneak: '#ffbe2e', sneakS: '#f08a1c', sole: '#fff6e6',
};
function dk(hex, f = .62) { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) * f | 0, g = (n >> 8 & 255) * f | 0, b = (n & 255) * f | 0; return `rgb(${r},${g},${b})`; }
function fs(x, fill, lw = 6, stroke) { x.fillStyle = fill; x.fill(); x.lineWidth = lw; x.strokeStyle = stroke || dk(typeof fill === 'string' ? fill : C.skin); x.lineJoin = 'round'; x.stroke(); }
function ell(x, cx, cy, rx, ry, r = 0) { x.beginPath(); x.ellipse(cx, cy, rx, ry, r, 0, TAU); }
function vgrad(x, y0, y1, a, b) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
function limb(x, pts, w, fill, out) {   // a round-capped stroke with an outline
  x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]);
  x.lineWidth = w + 10; x.strokeStyle = out; x.stroke(); x.lineWidth = w; x.strokeStyle = fill; x.stroke();
}
const armPts = (sx, a1, a2, L1 = 125, L2 = 112) => { const sh = [sx * 112, -548]; const e = [sh[0] + sx * Math.sin(a1) * L1, sh[1] + Math.cos(a1) * L1]; const a = a1 + a2; const h = [e[0] + sx * Math.sin(a) * L2, e[1] + Math.cos(a) * L2]; return [sh, e, h]; };

export function drawKid2d(x, who, p = {}, X = 0, Y = 0, S = 1) {
  const G = who === 'girl', back = !!p.back;
  x.save(); x.translate(X, Y); x.scale(S * (1 - 2 * Math.min(1, p.flip || 0) * 0), S);
  if (p.flip) x.scale(Math.max(.04, Math.abs(Math.cos(p.flip * Math.PI))), 1);   // the turn: squash through edge-on
  if (p.lean) x.rotate(p.lean);
  if (p.hop) x.translate(0, -p.hop);
  // ---------- pose ----------
  const w = p.walk || 0, sd = p.stride || 0;
  let aL = [.12, -.15], aR = [.12, -.15];
  if (!back && !p.hipsHands && sd) { aL = [.12 + Math.sin(w) * .25 * sd, -.2]; aR = [.12 - Math.sin(w) * .25 * sd, -.2]; }
  if (p.hipsHands) { const k = p.hipsHands; aL = [.12 + .5 * k, -.15 - 1.25 * k]; aR = [...aL]; }
  if (p.armL != null) aL = [p.armL, -.2]; if (p.armR != null) aR = [p.armR, -.2];
  if (p.cheer) { const k = p.cheer; aL = [.12 + 2.5 * k, .25 * k]; aR = [.12 + 2.5 * k, .25 * k]; }
  if (p.point) { const k = p.point; aR = [.12 + 1.45 * k, -.05 * k]; }          // the right arm (viewer's left) points out sideways
  if (p.chin) { const k = p.chin; aL = [.12 + 1.08 * k, -.15 - 3.34 * k, 112 + 58 * k]; }      // a hand at the chin
  if (back) { const t = aL; aL = aR; aR = t; }
  const legA = sd ? [Math.sin(w) * .22 * sd, -Math.sin(w) * .22 * sd] : [0, 0];
  const lift = sd ? [Math.max(0, -Math.sin(w)) * 14 * sd, Math.max(0, Math.sin(w)) * 14 * sd] : [0, 0];

  // ground shadow
  x.save(); ell(x, 0, 0, 150, 26); x.fillStyle = 'rgba(40,25,20,.16)'; x.fill(); x.restore();

  // ---------- hair behind (girl's long hair) ----------
  const headX = 0, headY = -790;
  x.save(); x.translate(0, -620); x.rotate(p.tilt || 0); x.translate(0, 620);
  if (G && !back) {
    x.beginPath(); x.moveTo(-200, -800); x.bezierCurveTo(-235, -620, -230, -480, -205, -405); x.quadraticCurveTo(-120, -385, -40, -410); x.lineTo(40, -410); x.quadraticCurveTo(120, -385, 205, -405); x.bezierCurveTo(230, -480, 235, -620, 200, -800); x.closePath();
    fs(x, vgrad(x, -900, -400, C.hairHi, C.hair), 6, dk(C.hair, .55));
  }
  x.restore();

  // ---------- legs ----------
  for (const s of [-1, 1]) {
    const i = s < 0 ? 0 : 1, hx = s * (G ? 46 : 50), hy = G ? -300 : -360;
    x.save(); x.translate(hx, hy - lift[i]); x.rotate(legA[i]);
    const L = (G ? 245 : 300) - 55;
    if (G) {
      limb(x, [[0, 0], [0, 130]], 50, C.skin, dk(C.skinS, .8));
      limb(x, [[0, 130], [0, L]], 54, C.sock, '#d9d2c6');
      x.beginPath(); x.rect(-27, 128, 54, 14); x.fillStyle = C.red; x.fill();
    } else {
      x.beginPath(); x.roundRect(-46, -10, 92, L - 20, 22); fs(x, vgrad(x, 0, L, C.jeans, dk(C.jeans, .88)), 6, dk(C.jeans, .6));
      x.beginPath(); x.roundRect(-50, L - 62, 100, 44, 14); fs(x, C.cuff, 6, dk(C.jeans, .6));
      x.beginPath(); x.rect(-40, L - 20, 80, 22); fs(x, C.sock, 5, '#d9d2c6');
    }
    // shoe
    x.translate(0, L + 25);
    if (back) { ell(x, 0, 0, G ? 46 : 54, G ? 26 : 30); fs(x, G ? C.shoeR : C.sneak, 6, dk(G ? C.shoeR : C.sneak, .6)); }
    else if (G) { ell(x, s * 6, 2, 50, 28); fs(x, C.shoeR, 6, dk(C.shoeR, .55)); x.beginPath(); x.moveTo(-26, -14); x.quadraticCurveTo(0, -30, 26, -14); x.lineWidth = 8; x.strokeStyle = dk(C.shoeR, .7); x.stroke(); }
    else {
      ell(x, s * 8, 0, 60, 32); fs(x, C.sneak, 6, dk(C.sneakS, .7));
      x.beginPath(); x.ellipse(s * 8, 16, 62, 14, 0, 0, Math.PI); fs(x, C.sole, 5, '#d8c9ad');
      x.beginPath(); x.moveTo(s * 8 - 30, -8); x.lineTo(s * 8 + 30, -8); x.lineWidth = 9; x.strokeStyle = C.sneakS; x.stroke();
    }
    x.restore();
  }

  // ---------- body ----------
  const arm = (side, a) => { const [sh, e, h] = armPts(side, a[0], a[1], 125, a[2] || 112); limb(x, [sh, e, h], 40, C.skin, dk(C.skinS, .8)); ell(x, h[0], h[1], 25, 25); fs(x, C.skin, 6, dk(C.skinS, .8)); return sh; };
  if (G) {
    const dress = () => { x.beginPath(); x.moveTo(-58, -566); x.lineTo(-112, -556); x.quadraticCurveTo(-122, -500, -104, -440); x.quadraticCurveTo(-150, -340, -172, -262); x.quadraticCurveTo(0, -232, 172, -262); x.quadraticCurveTo(150, -340, 104, -440); x.quadraticCurveTo(122, -500, 112, -556); x.lineTo(58, -566); x.closePath(); };
    // arms first when hands are on the hips? no: arms go over the dress
    dress(); x.save(); x.clip(); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? C.orange : C.red; x.fillRect(-200, -570 + i * 28, 400, 28); }
    x.fillStyle = vgrad(x, -570, -240, 'rgba(255,255,255,.12)', 'rgba(80,0,0,.12)'); x.fillRect(-200, -600, 400, 400); x.restore();
    dress(); x.lineWidth = 6; x.strokeStyle = dk(C.red, .6); x.stroke();
    x.fillStyle = C.white; for (let i = 0; i < 15; i++) { ell(x, -150 + i * 300 / 14, -260 + Math.abs(i - 7) * .6, 6, 6); x.fill(); }
  } else {
    x.beginPath(); x.roundRect(-126, -372, 252, 46, 16); fs(x, C.jeans, 6, dk(C.jeans, .6));   // waistband
    const tee = () => { x.beginPath(); x.moveTo(-55, -568); x.lineTo(-118, -556); x.quadraticCurveTo(-130, -470, -124, -350); x.quadraticCurveTo(0, -336, 124, -350); x.quadraticCurveTo(130, -470, 118, -556); x.lineTo(55, -568); x.closePath(); };
    tee(); x.save(); x.clip(); x.fillStyle = C.tee; x.fillRect(-200, -600, 400, 300);
    x.fillStyle = C.teeDot; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { ell(x, -130 + i * 52 + (j % 2) * 26, -545 + j * 38, 11, 7, .3); x.fill(); }
    x.fillStyle = vgrad(x, -570, -340, 'rgba(255,255,255,.12)', 'rgba(120,70,0,.14)'); x.fillRect(-200, -600, 400, 300); x.restore();
    tee(); x.lineWidth = 6; x.strokeStyle = dk(C.tee, .6); x.stroke();
  }
  // neck
  x.beginPath(); x.roundRect(-32, -640, 64, 86, 14); fs(x, C.skinS, 5, dk(C.skinS, .8));
  // arms (behind the hands-on-hips sleeves) + sleeves
  const sl = side => {
    x.save(); x.translate(side * 112, -548);
    if (G) { ell(x, side * 6, 8, 50, 44); x.save(); x.clip(); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? C.orange : C.red; x.fillRect(-60, -40 + i * 26, 120, 26); } x.restore(); ell(x, side * 6, 8, 50, 44); x.lineWidth = 6; x.strokeStyle = dk(C.red, .6); x.stroke(); }
    else { const a = (side < 0 ? aR : aL)[0]; x.rotate(-side * a); x.beginPath(); x.roundRect(-36, -22, 72, 70, 26); fs(x, C.tee, 6, dk(C.tee, .6)); x.beginPath(); x.moveTo(-30, 40); x.lineTo(30, 40); x.lineWidth = 4; x.strokeStyle = dk(C.tee, .75); x.stroke(); }
    x.restore();
  };
  // viewer's left arm = kid's right
  arm(-1, aR); arm(1, aL); sl(-1); sl(1);
  if (!back && G) {   // Peter Pan collar
    for (const s of [-1, 1]) { ell(x, s * 34, -556, 42, 22, s * .25); fs(x, C.white, 5, '#d6cdbf'); }
  }
  if (!back && !G) { x.beginPath(); x.ellipse(0, -566, 56, 20, 0, 0, Math.PI); x.lineWidth = 13; x.strokeStyle = C.collar; x.stroke(); }

  // ---------- head ----------
  x.save(); x.translate(0, -620); x.rotate(p.tilt || 0); x.translate(0, 620);
  const lx = (p.look?.[0] || 0) * 12, ly = (p.look?.[1] || 0) * 12;
  if (!G || back) for (const s of [-1, 1]) { ell(x, s * 186, -770, 34, 42); fs(x, C.skin, 6, dk(C.skinS, .75)); }
  ell(x, headX, headY, 188, 178); const fg = x.createRadialGradient(-60, -860, 20, 0, -790, 230); fg.addColorStop(0, '#ffe4cf'); fg.addColorStop(1, C.skin); fs(x, fg, 6, dk(C.skinS, .78));
  if (back) {
    // back of the head: all hair
    if (G) {
      x.beginPath(); x.moveTo(-200, -790); x.bezierCurveTo(-240, -600, -225, -470, -205, -405); x.quadraticCurveTo(0, -370, 205, -405); x.bezierCurveTo(225, -470, 240, -600, 200, -790); x.bezierCurveTo(190, -990, -190, -990, -200, -790); x.closePath();
      fs(x, vgrad(x, -980, -400, C.hairHi, C.hair), 6, dk(C.hair, .55));
      x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 5; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 40, -900); x.quadraticCurveTo(i * 52, -640, i * 46, -420); x.stroke(); }
    } else {
      x.beginPath(); for (let i = 0; i <= 20; i++) { const a = Math.PI * (.92 + i / 20 * 1.16), r = (i % 2 ? 200 : 222); x.lineTo(Math.cos(a) * r, -800 + Math.sin(a) * r * .98); } x.lineTo(185, -700); x.quadraticCurveTo(0, -650, -185, -700); x.closePath();
      fs(x, vgrad(x, -1020, -650, C.hairHi, C.hair), 6, dk(C.hair, .55));
    }
  } else {
    // face
    const E = p.eyes || 'open', bl = p.blink || 0;
    for (const s of [-1, 1]) {
      const ex = s * 72 + lx, ey = -785 + ly;
      if (E === 'happy') { x.beginPath(); x.arc(ex, ey + 12, 30, Math.PI * 1.15, Math.PI * 1.85); x.lineWidth = 10; x.lineCap = 'round'; x.strokeStyle = C.pupil; x.stroke(); continue; }
      const k = E === 'wide' ? 1.12 : 1, sy = Math.max(.08, 1 - bl);
      if (sy < .2) { x.beginPath(); x.moveTo(ex - 30, ey); x.quadraticCurveTo(ex, ey + 10, ex + 30, ey); x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = C.pupil; x.stroke(); continue; }
      x.save(); x.translate(ex, ey); x.scale(k, k * sy);
      ell(x, 0, 0, 36, 45); x.fillStyle = C.eye; x.fill(); x.lineWidth = 4; x.strokeStyle = C.pupil; x.stroke();
      ell(x, lx * .25, ly * .3 + 3, 26, 32); x.fillStyle = C.pupil; x.fill();
      ell(x, -11 + lx * .2, -16, 12, 13); x.fillStyle = '#fff'; x.fill(); ell(x, 12, 14, 6, 6); x.fill();
      x.restore();
      if (G) { x.beginPath(); x.moveTo(ex - s * 4 - 34 * s * 0, ey - 40); x.lineWidth = 0; }   // (girl: lashes)
      if (G) { x.beginPath(); x.moveTo(ex + s * 30, ey - 30); x.lineTo(ex + s * 44, ey - 40); x.lineWidth = 6; x.strokeStyle = C.pupil; x.lineCap = 'round'; x.stroke(); }
    }
    if (p.puzzled) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 50 + lx, -850 + (s > 0 ? -10 : 4)); x.lineTo(s * 100 + lx, -852 + (s > 0 ? -18 : 8)); x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = dk(C.hair, .9); x.stroke(); }
    for (const s of [-1, 1]) { const g = x.createRadialGradient(s * 120, -720, 0, s * 120, -720, 42); g.addColorStop(0, C.cheek); g.addColorStop(1, 'rgba(255,120,130,0)'); x.fillStyle = g; x.fillRect(s * 120 - 45, -765, 90, 90); }
    ell(x, lx * .6, -728 + ly * .5, 13, 9); x.fillStyle = C.nose; x.fill();
    const M = p.mouth || 'smile', mx = lx * .6, my = -688 + ly * .5;
    x.lineCap = 'round'; x.strokeStyle = C.mouth; x.lineWidth = 7;
    if (M === 'smile') { x.beginPath(); x.arc(mx, my - 18, 26, Math.PI * .2, Math.PI * .8); x.stroke(); }
    else if (M === 'o') { ell(x, mx, my, 13, 16); x.fillStyle = C.mouth; x.fill(); }
    else if (M === 'hmm') { x.beginPath(); x.moveTo(mx - 18, my + 2); x.quadraticCurveTo(mx, my - 6, mx + 20, my - 6); x.stroke(); }
    else { // grin / open
      x.beginPath(); x.moveTo(mx - 34, my - 10); x.quadraticCurveTo(mx, my - 4, mx + 34, my - 10); x.quadraticCurveTo(mx + 30, my + (M === 'open' ? 34 : 26), mx, my + (M === 'open' ? 36 : 28)); x.quadraticCurveTo(mx - 30, my + (M === 'open' ? 34 : 26), mx - 34, my - 10); x.closePath(); x.fillStyle = C.mouth; x.fill();
      x.save(); x.clip(); ell(x, mx, my + 26, 22, 12); x.fillStyle = C.tongue; x.fill(); x.fillStyle = '#fff'; x.fillRect(mx - 30, my - 12, 60, 10); x.restore();
    }
    // hair in front
    if (G) {
      x.beginPath(); x.moveTo(-205, -720); x.bezierCurveTo(-235, -930, -110, -1000, 0, -990); x.bezierCurveTo(130, -985, 230, -920, 205, -700);
      x.bezierCurveTo(196, -760, 170, -820, 120, -845); x.bezierCurveTo(70, -870, 10, -860, -40, -835); x.bezierCurveTo(-100, -820, -150, -790, -205, -720); x.closePath();
      fs(x, vgrad(x, -1000, -700, C.hairHi, C.hair), 6, dk(C.hair, .55));
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 205, -760); x.bezierCurveTo(s * 222, -650, s * 215, -560, s * 196, -470); x.lineTo(s * 172, -500); x.bezierCurveTo(s * 186, -600, s * 186, -680, s * 176, -760); x.closePath(); fs(x, C.hair, 5, dk(C.hair, .55)); }
      x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 5; x.beginPath(); x.moveTo(-120, -950); x.quadraticCurveTo(-40, -980, 60, -960); x.stroke();
    } else {
      x.beginPath(); const pts = [[-195, -740], [-215, -830], [-185, -900], [-200, -940], [-140, -960], [-120, -1010], [-60, -990], [-20, -1035], [30, -995], [90, -1015], [110, -970], [175, -965], [170, -910], [210, -880], [196, -800], [205, -740]];
      x.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; x.quadraticCurveTo((a[0] + b[0]) / 2 + (i % 2 ? -8 : 8), (a[1] + b[1]) / 2 - 10, b[0], b[1]); }
      // fringe swept to one side, with a few points
      x.bezierCurveTo(185, -800, 165, -845, 125, -858); x.quadraticCurveTo(110, -835, 85, -828); x.quadraticCurveTo(75, -860, 40, -872); x.quadraticCurveTo(20, -848, -10, -842); x.quadraticCurveTo(-30, -880, -75, -888); x.quadraticCurveTo(-95, -860, -120, -852); x.bezierCurveTo(-150, -840, -178, -800, -195, -740); x.closePath();
      fs(x, vgrad(x, -1030, -760, C.hairHi, C.hair), 6, dk(C.hair, .55));
    }
  }
  if (G) {   // red headband + bow
    x.beginPath(); x.ellipse(0, -795, 203, 196, 0, Math.PI * 1.06, Math.PI * 1.94); x.lineWidth = 22; x.lineCap = 'round'; x.strokeStyle = dk(C.red, .65); x.stroke(); x.lineWidth = 14; x.strokeStyle = C.red; x.stroke();
    x.save(); x.translate(back ? 135 : -135, -940); x.rotate(back ? .4 : -.4);
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * 40, -50, s * 75, -20, s * 62, 12); x.bezierCurveTo(s * 55, 30, s * 25, 18, 0, 0); fs(x, C.red, 5, dk(C.red, .55)); }
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 6); x.lineTo(s * 26, 48); x.lineTo(s * 8, 44); x.closePath(); fs(x, C.red, 4, dk(C.red, .55)); }
    ell(x, 0, 2, 14, 14); fs(x, '#c92a22', 4, dk(C.red, .5));
    x.restore();
  }
  x.restore();   // head tilt
  if (p.chin && !back) { const [, e, h] = armPts(1, aL[0], aL[1], 125, aL[2]); limb(x, [e, h], 40, C.skin, dk(C.skinS, .8)); ell(x, h[0], h[1], 26, 24); fs(x, C.skin, 6, dk(C.skinS, .8)); }   // hand at the chin, over the face
  x.restore();
}
// screen-space position of the head top / mouth for speech bubbles: feet (X,Y), scale S → [x, y] of the head
export const headAnchor = (X, Y, S) => [X, Y - 1000 * S];
