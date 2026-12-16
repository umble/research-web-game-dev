// The real-world kids: chibi anime, soft pastels, clean thin lines and cel shading (one hard-edged shadow tone).
// drawKid2d(x, who, p, X, Y, S): feet centre at (X, Y), scale S (1 = about 1000 px tall).
// p = { back, flip (0..1 turn squash), hipsHands, point, chin, cheer, walk, stride, tilt, look:[lx,ly], eyes, mouth, blink, puzzled, hop, lean }
const TAU = Math.PI * 2;
const LINE = '#4a3234';
const C = {
  skin: '#ffe6d6', skinS: '#f6c6b2', blush: 'rgba(255,135,150,.45)',
  gHair: '#6a4434', gHairS: '#4e3026', gHairHi: '#a77a62',
  bHair: '#7a5238', bHairS: '#5a3a28', bHairHi: '#b8896a',
  gIris: ['#3c2018', '#a8603a', '#f2b070'], bIris: ['#2a1c18', '#7a4a30', '#d6a070'],
  dress: '#f8bfd3', dressS: '#e99cba', collar: '#fffaf6', bow: '#c3aef0', bowS: '#a38ad8',
  sock: '#fffaf6', sockS: '#e6dcd6', gShoe: '#c3aef0', gShoeS: '#a38ad8',
  tee: '#aed6f6', teeS: '#86bce8', shorts: '#f3dfbc', shortsS: '#dcc296', sneak: '#fffaf6', sneakS: '#d9e6f2', sneakAcc: '#86bce8',
  mouth: '#b4485a', tongue: '#ff9aa8',
};
function ell(x, cx, cy, rx, ry, r = 0) { x.beginPath(); x.ellipse(cx, cy, rx, ry, r, 0, TAU); }
function ink(x, lw = 4.5) { x.lineWidth = lw; x.strokeStyle = LINE; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); }
function fillInk(x, col, lw) { x.fillStyle = col; x.fill(); ink(x, lw); }
// cel shade: clip to pathFn, fill shadeFn's shape in a shadow tone
function cel(x, pathFn, col, shadeFn) { x.save(); pathFn(); x.clip(); x.beginPath(); shadeFn(); x.fillStyle = col; x.fill(); x.restore(); }
function poly(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]); x.closePath(); }
function limb(x, pts, w, fill) {
  x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]);
  x.lineWidth = w + 9; x.strokeStyle = LINE; x.stroke(); x.lineWidth = w; x.strokeStyle = fill; x.stroke();
}
const SH = [80, -438];   // shoulder
const armPts = (sx, a1, a2, L1 = 88, L2 = 80) => { const sh = [sx * SH[0], SH[1]]; const e = [sh[0] + sx * Math.sin(a1) * L1, sh[1] + Math.cos(a1) * L1]; const a = a1 + a2; return [sh, e, [e[0] + sx * Math.sin(a) * L2, e[1] + Math.cos(a) * L2]]; };

function faceShape(x) {   // round cranium, soft cheeks, small chin
  x.beginPath(); x.moveTo(-226, -700);
  x.bezierCurveTo(-226, -850, -120, -935, 0, -935); x.bezierCurveTo(120, -935, 226, -850, 226, -700);
  x.bezierCurveTo(226, -600, 160, -520, 0, -498); x.bezierCurveTo(-160, -520, -226, -600, -226, -700); x.closePath();
}
function bowShape(x, s, a = 46, b = 56) { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * a, -a, s * b, 8); x.quadraticCurveTo(s * b / 2, 22, 0, 0); }

export function drawKid2d(x, who, p = {}, X = 0, Y = 0, S = 1) {
  const G = who === 'girl', back = !!p.back;
  const H = G ? [C.gHair, C.gHairS, C.gHairHi] : [C.bHair, C.bHairS, C.bHairHi];
  x.save(); x.translate(X, Y); x.scale(S, S);
  if (p.flip) x.scale(Math.max(.04, Math.abs(Math.cos(p.flip * Math.PI))), 1);
  ell(x, 0, 0, 125, 20); x.fillStyle = 'rgba(60,40,50,.14)'; x.fill();   // ground shadow
  if (p.lean) x.rotate(p.lean);
  if (p.hop) x.translate(0, -p.hop);

  // ---------- pose ----------
  const w = p.walk || 0, sd = p.stride || 0;
  let aL = [.15, -.1], aR = [.15, -.1];
  if (sd) { aL = [.15 + Math.sin(w) * .35 * sd, -.25]; aR = [.15 - Math.sin(w) * .35 * sd, -.25]; }
  if (p.hipsHands) { const k = p.hipsHands; aL = [.15 + .55 * k, -.1 - 1.35 * k]; aR = [...aL]; }
  if (p.cheer) { const k = p.cheer; aL = [.15 + 2.55 * k, .2 * k]; aR = [...aL]; }
  if (p.point) { const k = p.point; aR = [.15 + 1.45 * k, -.05 * k]; }
  if (p.chin) { const k = p.chin; aL = [.15 + 1.05 * k, -.1 - 3.38 * k, 80 + 50 * k]; }
  if (back) { const t = aL; aL = aR; aR = t; }
  const legA = sd ? [Math.sin(w) * .25 * sd, -Math.sin(w) * .25 * sd] : [0, 0];
  const lift = sd ? [Math.max(0, -Math.sin(w)) * 12 * sd, Math.max(0, Math.sin(w)) * 12 * sd] : [0, 0];
  const headT = () => { x.translate(0, -470); x.rotate(p.tilt || 0); x.translate(0, 470); };

  // ---------- long hair behind (girl, front view) ----------
  if (G && !back) {
    x.save(); headT();
    const mass = () => poly(x, [[-232, -740], [-252, -560], [-248, -400], [-232, -300], [-196, -338], [-160, -282], [-120, -330], [-70, -300], [70, -300], [120, -330], [160, -282], [196, -338], [232, -300], [248, -400], [252, -560], [232, -740]]);
    mass(); fillInk(x, H[0]); cel(x, mass, H[1], () => x.rect(150, -800, 300, 600));
    x.restore();
  }

  // ---------- legs ----------
  for (const s of [-1, 1]) {
    const i = s < 0 ? 0 : 1, L = 188, top = G ? 78 : 118;
    x.save(); x.translate(s * 38, (G ? -235 : -228) - lift[i]); x.rotate(legA[i]);
    limb(x, [[0, 0], [0, L - 16]], 40, C.skin);
    const sock = () => { x.beginPath(); x.roundRect(-23, top, 46, L - top, 10); };
    sock(); fillInk(x, C.sock, 4); cel(x, sock, C.sockS, () => x.rect(8, 0, 30, L + 20));
    if (G) { x.beginPath(); x.moveTo(-21, top + 12); x.lineTo(21, top + 12); x.lineWidth = 5; x.strokeStyle = C.bow; x.stroke(); }
    x.translate(0, L + 6);
    if (G) {
      ell(x, s * 4, 6, 40, 25); fillInk(x, C.gShoe); cel(x, () => ell(x, s * 4, 6, 40, 25), C.gShoeS, () => x.rect(-60, 12, 120, 30));
      if (!back) { x.beginPath(); x.moveTo(-18, -10); x.quadraticCurveTo(0, -20, 18, -10); x.lineWidth = 6; x.strokeStyle = C.gShoeS; x.stroke(); }
    } else {
      ell(x, s * 6, 4, 46, 27); fillInk(x, C.sneak); cel(x, () => ell(x, s * 6, 4, 46, 27), C.sneakS, () => x.rect(-60, 10, 120, 30));
      x.beginPath(); x.moveTo(s * 6 - 30, 14); x.lineTo(s * 6 + 30, 14); x.lineWidth = 5; x.strokeStyle = C.sneakAcc; x.stroke();
      if (!back) { x.beginPath(); x.arc(s * 6, -2, 12, Math.PI, TAU); x.lineWidth = 4; x.strokeStyle = C.sneakAcc; x.stroke(); }
    }
    x.restore();
  }

  // ---------- body ----------
  const arm = (side, a) => { const [sh, e, h] = armPts(side, a[0], a[1], 88, a[2] || 80); limb(x, [sh, e, h], 30, C.skin); ell(x, h[0], h[1], 19, 19); fillInk(x, C.skin, 4); };
  if (G) {
    const dress = () => { x.beginPath(); x.moveTo(-44, -462); x.lineTo(-84, -452); x.quadraticCurveTo(-92, -400, -78, -360); x.quadraticCurveTo(-118, -290, -142, -222);
      for (let i = 1; i <= 8; i++) { const xx = -142 + i * 284 / 8; x.quadraticCurveTo(xx - 284 / 16, -196, xx, -222); }   // scalloped hem
      x.quadraticCurveTo(118, -290, 78, -360); x.quadraticCurveTo(92, -400, 84, -452); x.lineTo(44, -462); x.closePath(); };
    arm(-1, aR); arm(1, aL);
    dress(); fillInk(x, C.dress); cel(x, dress, C.dressS, () => { x.moveTo(30, -470); x.quadraticCurveTo(70, -360, 60, -200); x.lineTo(200, -200); x.lineTo(200, -470); x.closePath(); });
    if (!back) {
      x.beginPath(); x.moveTo(-80, -366); x.quadraticCurveTo(0, -356, 80, -366); x.lineWidth = 4; x.strokeStyle = C.dressS; x.stroke();   // waist seam
      for (const s of [-1, 1]) { ell(x, s * 26, -456, 34, 17, s * .3); fillInk(x, C.collar, 4); }
      x.save(); x.translate(0, -432);   // lavender ribbon at the chest
      for (const s of [-1, 1]) { bowShape(x, s, 26, 34); fillInk(x, C.bow, 3.5); }
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 2); x.lineTo(s * 14, 34); x.lineTo(s * 2, 30); x.closePath(); fillInk(x, C.bowS, 3); }
      ell(x, 0, 2, 9, 9); fillInk(x, C.bowS, 3); x.restore();
    } else { x.save(); x.translate(0, -366); for (const s of [-1, 1]) { bowShape(x, s, 36, 44); fillInk(x, C.bow, 3.5); } ell(x, 0, 2, 10, 10); fillInk(x, C.bowS, 3); x.restore(); }
    for (const s of [-1, 1]) { const pf = () => ell(x, s * 84, -440, 30, 26); pf(); fillInk(x, C.dress); cel(x, pf, C.dressS, () => x.rect(s * 84 + (s > 0 ? 2 : -40), -470, 38, 60)); }   // puff sleeves
  } else {
    const shorts = () => { x.beginPath(); x.roundRect(-82, -312, 164, 100, 14); };
    shorts(); fillInk(x, C.shorts); cel(x, shorts, C.shortsS, () => x.rect(30, -320, 80, 120));
    x.beginPath(); x.moveTo(0, -290); x.lineTo(0, -214); ink(x, 4);
    arm(-1, aR); arm(1, aL);
    const tee = () => { x.beginPath(); x.moveTo(-44, -464); x.lineTo(-86, -452); x.quadraticCurveTo(-94, -380, -88, -300); x.quadraticCurveTo(0, -290, 88, -300); x.quadraticCurveTo(94, -380, 86, -452); x.lineTo(44, -464); x.closePath(); };
    tee(); fillInk(x, C.tee); cel(x, tee, C.teeS, () => { x.moveTo(36, -470); x.quadraticCurveTo(66, -380, 56, -290); x.lineTo(200, -290); x.lineTo(200, -470); x.closePath(); });
    if (!back) {
      x.beginPath(); x.moveTo(-40, -462); x.quadraticCurveTo(0, -430, 40, -462); ink(x, 4);
      // a small white star on the tee
      x.save(); x.translate(-38, -370); x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 9 : 20; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); fillInk(x, '#fffaf6', 3); x.restore();
    }
    for (const s of [-1, 1]) { x.save(); x.translate(s * 82, -444); const a = (s < 0 ? aR : aL)[0]; x.rotate(-s * a); x.beginPath(); x.roundRect(-26, -16, 52, 56, 18); fillInk(x, C.tee, 4); x.restore(); }
  }
  x.beginPath(); x.roundRect(-20, -505, 40, 50, 8); fillInk(x, C.skinS, 4);   // neck

  // ---------- head ----------
  x.save(); headT();
  const lx = (p.look?.[0] || 0) * 14, ly = (p.look?.[1] || 0) * 12;
  if (!G || back) for (const s of [-1, 1]) { ell(x, s * 222, -660, 26, 34); fillInk(x, C.skin, 4); }
  faceShape(x); fillInk(x, C.skin);
  if (back) {
    if (G) {
      const mass = () => poly(x, [[-238, -720], [-252, -560], [-248, -400], [-232, -300], [-196, -338], [-160, -282], [-120, -330], [-80, -290], [-40, -330], [0, -284], [40, -330], [80, -290], [120, -330], [160, -282], [196, -338], [232, -300], [248, -400], [252, -560], [238, -720], [200, -880], [100, -940], [0, -955], [-100, -940], [-200, -880]]);
      mass(); fillInk(x, H[0]); cel(x, mass, H[1], () => { x.moveTo(110, -960); x.quadraticCurveTo(200, -700, 170, -280); x.lineTo(300, -280); x.lineTo(300, -960); x.closePath(); });
      x.strokeStyle = H[1]; x.lineWidth = 4; for (const k of [-90, 0, 90]) { x.beginPath(); x.moveTo(k * .6, -900); x.quadraticCurveTo(k, -600, k * 1.1, -330); x.stroke(); }
      x.save(); x.translate(0, -560); for (const s of [-1, 1]) { bowShape(x, s, 48, 54); fillInk(x, C.bow, 4); } ell(x, 0, 2, 13, 13); fillInk(x, C.bowS, 3.5); x.restore();
    } else {
      const sp = []; for (let i = 0; i <= 22; i++) { const a = Math.PI * (.86 + i / 22 * 1.28), r = i % 2 ? 228 : 262; sp.push([Math.cos(a) * r, -712 + Math.sin(a) * r]); }
      sp.push([232, -560], [150, -520], [60, -545], [0, -505], [-60, -545], [-150, -520], [-232, -560]);
      poly(x, sp); fillInk(x, H[0]); cel(x, () => poly(x, sp), H[1], () => { x.moveTo(110, -1000); x.quadraticCurveTo(210, -800, 180, -520); x.lineTo(300, -520); x.lineTo(300, -1000); x.closePath(); });
    }
  } else {
    const bangs = G
      ? [[-236, -720], [-228, -630], [-198, -705], [-160, -652], [-118, -725], [-72, -670], [-24, -735], [28, -676], [80, -732], [124, -664], [170, -722], [208, -640], [236, -720]]
      : [[-236, -712], [-222, -650], [-196, -716], [-150, -664], [-118, -738], [-62, -676], [-36, -748], [18, -680], [50, -752], [106, -682], [130, -738], [190, -668], [236, -712]];
    // cel shadow cast by the bangs on the forehead
    cel(x, () => faceShape(x), C.skinS, () => { x.moveTo(-240, -760); for (const [bx, by] of bangs) x.lineTo(bx + 10, by + 22); x.lineTo(240, -760); x.closePath(); });
    // eyes
    const E = p.eyes || 'open', bl = p.blink || 0, IR = G ? C.gIris : C.bIris;
    for (const s of [-1, 1]) {
      const ex = s * 88 + lx * .6, ey = -630 + ly * .4;
      if (E === 'happy') { x.beginPath(); x.moveTo(ex - 40, ey + 8); x.quadraticCurveTo(ex, ey - 34, ex + 40, ey + 8); x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = LINE; x.stroke(); continue; }
      const sy = Math.max(.06, 1 - bl);
      if (sy < .25) { x.beginPath(); x.moveTo(ex - 40, ey + 6); x.quadraticCurveTo(ex, ey + 18, ex + 40, ey + 6); x.lineWidth = 8; x.lineCap = 'round'; x.strokeStyle = LINE; x.stroke(); continue; }
      const k = E === 'wide' ? 1.1 : 1;
      x.save(); x.translate(ex, ey); x.scale(k, k * sy);
      const white = () => { x.beginPath(); x.moveTo(-46, -24); x.bezierCurveTo(-46, -66, 46, -66, 46, -24); x.bezierCurveTo(48, 30, 30, 64, 0, 64); x.bezierCurveTo(-30, 64, -48, 30, -46, -24); x.closePath(); };
      white(); x.fillStyle = '#ffffff'; x.fill();
      x.save(); white(); x.clip();
      const ix = lx * .5, iy = ly * .4 + 8;
      const g = x.createLinearGradient(0, iy - 58, 0, iy + 56); g.addColorStop(0, IR[0]); g.addColorStop(.55, IR[1]); g.addColorStop(1, IR[2]);
      ell(x, ix, iy, 38, 56); x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = IR[0]; x.stroke();
      ell(x, ix, iy - 4, 17, 26); x.fillStyle = IR[0]; x.fill();
      x.fillStyle = '#fff'; ell(x, ix - 14, iy - 24, 15, 19, -.3); x.fill(); ell(x, ix + 16, iy + 24, 8, 8); x.fill(); ell(x, ix - 18, iy + 30, 4, 4); x.fill();
      x.fillStyle = 'rgba(255,255,255,.25)'; ell(x, ix, iy + 30, 26, 14); x.fill();
      x.restore();
      x.beginPath(); x.moveTo(-50, -18); x.bezierCurveTo(-44, -66, 44, -66, 52, -22); x.lineWidth = 9; x.strokeStyle = LINE; x.lineCap = 'round'; x.stroke();   // upper lash line
      if (G) { x.beginPath(); x.moveTo(s * 50, -24); x.lineTo(s * 64, -38); x.lineWidth = 7; x.stroke(); x.beginPath(); x.moveTo(s * 46, -8); x.lineTo(s * 58, -16); x.lineWidth = 5; x.stroke(); }
      x.beginPath(); x.moveTo(-14, 66); x.lineTo(14, 66); x.lineWidth = 4; x.strokeStyle = 'rgba(74,50,52,.6)'; x.stroke();
      x.restore();
    }
    // brows: thin, high (partly under the bangs)
    for (const s of [-1, 1]) { const by = -712 + (p.puzzled ? (s > 0 ? -14 : 8) : 0) + (E === 'wide' ? -10 : 0); x.beginPath(); x.moveTo(s * 60 + lx * .5, by); x.quadraticCurveTo(s * 92 + lx * .5, by - 12, s * 124 + lx * .5, by + 4); x.lineWidth = 6; x.strokeStyle = H[1]; x.lineCap = 'round'; x.stroke(); }
    // blush with three little hatch lines
    for (const s of [-1, 1]) { const bx = s * 126, by = -578; const g = x.createRadialGradient(bx, by, 0, bx, by, 44); g.addColorStop(0, C.blush); g.addColorStop(1, 'rgba(255,135,150,0)'); x.fillStyle = g; x.fillRect(bx - 46, by - 30, 92, 60);
      x.strokeStyle = 'rgba(232,96,120,.7)'; x.lineWidth = 3.5; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(bx + i * 14 - 5, by + 6); x.lineTo(bx + i * 14 + 5, by - 6); x.stroke(); } }
    x.beginPath(); x.moveTo(lx * .7 - 3, -580 + ly * .3); x.lineTo(lx * .7 + 4, -576 + ly * .3); x.lineWidth = 4; x.strokeStyle = C.skinS; x.stroke();   // nose
    const M = p.mouth || 'smile', mx = lx * .7, my = -552 + ly * .3;
    x.strokeStyle = LINE; x.lineWidth = 5; x.lineCap = 'round';
    if (M === 'smile') { x.beginPath(); x.moveTo(mx - 18, my - 6); x.quadraticCurveTo(mx - 9, my + 4, mx, my - 2); x.quadraticCurveTo(mx + 9, my + 4, mx + 18, my - 6); x.stroke(); }
    else if (M === 'o') { ell(x, mx, my, 12, 15); x.fillStyle = C.mouth; x.fill(); ink(x, 4); }
    else if (M === 'hmm') { x.beginPath(); x.moveTo(mx - 16, my + 2); x.quadraticCurveTo(mx, my - 4, mx + 16, my - 2); x.stroke(); }
    else { const o = M === 'open' ? 1.2 : 1; x.beginPath(); x.moveTo(mx - 28, my - 10); x.quadraticCurveTo(mx, my - 2, mx + 28, my - 10); x.quadraticCurveTo(mx + 20, my + 22 * o, mx, my + 24 * o); x.quadraticCurveTo(mx - 20, my + 22 * o, mx - 28, my - 10); x.closePath(); x.fillStyle = C.mouth; x.fill(); x.save(); x.clip(); ell(x, mx, my + 26 * o, 18, 12); x.fillStyle = C.tongue; x.fill(); x.restore(); ink(x, 4); }
    // hair in front: spikes (boy), cranium cap with pointed bang clumps, highlight ring, side locks (girl)
    if (!G) { poly(x, [[-226, -760], [-268, -820], [-208, -850], [-232, -920], [-150, -920], [-140, -990], [-70, -950], [-20, -1010], [30, -955], [100, -995], [120, -935], [200, -935], [190, -870], [262, -840], [226, -760]]); fillInk(x, H[0]); }
    const cap = () => { x.beginPath(); x.moveTo(-236, -700); x.bezierCurveTo(-240, -880, -130, -960, 0, -960); x.bezierCurveTo(130, -960, 240, -880, 236, -700);
      for (let i = bangs.length - 1; i >= 0; i--) x.lineTo(bangs[i][0], bangs[i][1]); x.closePath(); };
    cap(); fillInk(x, H[0]);
    cel(x, cap, H[1], () => { x.moveTo(120, -990); x.quadraticCurveTo(205, -860, 182, -620); x.lineTo(300, -620); x.lineTo(300, -990); x.closePath(); });
    cel(x, cap, H[2], () => { x.ellipse(-20, -860, 170, 26, -.05, Math.PI * 1.05, Math.PI * 1.95); x.ellipse(-20, -846, 170, 20, -.05, Math.PI * 1.95, Math.PI * 1.05, true); });
    if (G) {
      for (const s of [-1, 1]) {
        const lock = () => poly(x, [[s * 236, -700], [s * 250, -560], [s * 238, -440], [s * 214, -360], [s * 206, -450], [s * 196, -560], [s * 204, -650]]);
        lock(); fillInk(x, H[0]); if (s > 0) cel(x, lock, H[1], () => x.rect(210, -720, 60, 400));
      }
      x.save(); x.translate(-170, -860); x.rotate(-.5);   // lavender ribbon (her right)
      for (const s of [-1, 1]) { bowShape(x, s); fillInk(x, C.bow, 4); cel(x, () => bowShape(x, s), C.bowS, () => x.rect(-60, 0, 120, 30)); }
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 4); x.lineTo(s * 18, 52); x.lineTo(s * 4, 48); x.closePath(); fillInk(x, C.bowS, 3.5); }
      ell(x, 0, 2, 13, 13); fillInk(x, C.bowS, 3.5); x.restore();
    }
  }
  x.restore();
  if (p.chin && !back) { const [, e, h] = armPts(1, aL[0], aL[1], 88, aL[2]); limb(x, [e, h], 30, C.skin); ell(x, h[0], h[1], 20, 18); fillInk(x, C.skin, 4); }   // hand at the chin, over the face
  x.restore();
}
export const headAnchor = (X, Y, S) => [X, Y - 960 * S];
