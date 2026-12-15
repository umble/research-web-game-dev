// The two curious kids (no names in episode 1): cut-paper actors, front + back drawings, redrawn when the pose changes
import * as THREE from 'three';
import { TAU, clamp } from './lib.js';
import { cv, finishCut, sh, blob, crescent, INK, rr } from './paper.js';
import { texOf } from './book.js';
import { blobShadow } from './cutmesh.js';

export const KW = 900, KH = 1160, FOOT = 1090;
const LW = 9, LW2 = 6;
export const LOOK = {
  girl: { skin: '#c68b5f', skinS: '#a46d45', hair: '#3a2520', hairS: '#24160f', top: '#ffc93c', topS: '#e9a51f', leg: '#7a4fc9', legS: '#5e39a3', shoe: '#e8513f', cheek: 'rgba(240,90,90,.45)' },
  boy: { skin: '#ffd9b5', skinS: '#efb88b', hair: '#e07a35', hairS: '#b85a22', top: '#3fb6a8', topS: '#2a8f84', leg: '#3a5a99', legS: '#2a4277', shoe: '#ffffff', cheek: 'rgba(255,120,120,.45)' },
};

function leg(a, C, hx, ang, lift, sit) {
  a.save(); a.translate(hx, sit ? 900 : 930); a.rotate(ang);
  if (sit) { // folded forward: thigh toward the viewer, foot below the knee
    rr(a, -30, -10, 60, 64, 26); sh(a, C.leg, LW2);
    blob(a, 0, 70, 50, 28, .03, 3); sh(a, C.shoe, LW2 + 1);
  } else {
    rr(a, -26, -10, 52, 112 - lift, 22); sh(a, C.leg, LW2);
    blob(a, 14, 112 - lift, 54, 30, .03, 3); sh(a, C.shoe, LW2 + 1);
    a.beginPath(); a.ellipse(26, 100 - lift, 18, 8, -.2, 0, TAU); a.fillStyle = 'rgba(255,255,255,.35)'; a.fill();
  }
  a.restore();
}
function arm(a, C, sx, ang, side, sleeve) {
  a.save(); a.translate(sx, 742); a.rotate(ang * side);
  rr(a, -22, -10, 44, 150, 22); sh(a, C.skin, LW2);
  rr(a, -26, -14, 52, 62, 22); sh(a, sleeve, LW2);
  a.beginPath(); a.arc(0, 154, 31, 0, TAU); sh(a, C.skin, LW2);
  a.restore();
}
function eye(a, ex, ey, p, scale = 1) {
  const { blink = 0, eyes = 'open', look = [0, 0] } = p;
  a.strokeStyle = INK; a.lineCap = 'round';
  if (eyes === 'happy') { a.beginPath(); a.moveTo(ex - 28, ey + 8); a.quadraticCurveTo(ex, ey - 40, ex + 28, ey + 8); a.lineWidth = 12; a.stroke(); return; }
  if (eyes === 'closed' || blink > .85) { a.beginPath(); a.moveTo(ex - 26, ey + 4); a.quadraticCurveTo(ex, ey + 18, ex + 26, ey + 4); a.lineWidth = 11; a.stroke(); return; }
  const big = (eyes === 'wide' ? 1.2 : 1) * scale, ry = 50 * big * (1 - blink * .9), rx = 27 * big;
  a.beginPath(); a.ellipse(ex + look[0] * 10, ey + look[1] * 12, rx, ry, 0, 0, TAU); a.fillStyle = INK; a.fill();
  if (ry > 18) {
    a.beginPath(); a.ellipse(ex + look[0] * 10 - 8, ey + look[1] * 12 - ry * .42, 10 * big, 15 * big, -.2, 0, TAU); a.fillStyle = '#fff'; a.fill();
    a.beginPath(); a.ellipse(ex + look[0] * 10 + 7, ey + look[1] * 12 + ry * .45, 5, 7, 0, 0, TAU); a.fill();
  }
}
function mouthAt(a, mx, my, mouth) {
  a.lineCap = 'round'; a.strokeStyle = INK;
  if (mouth === 'smile') { a.beginPath(); a.moveTo(mx - 32, my - 4); a.quadraticCurveTo(mx, my + 28, mx + 32, my - 4); a.lineWidth = 9; a.stroke(); }
  else if (mouth === 'open' || mouth === 'grin') {
    const h = mouth === 'grin' ? 36 : 50; a.beginPath(); a.moveTo(mx - 40, my - 10); a.quadraticCurveTo(mx, my + h * 1.5, mx + 40, my - 10); a.closePath(); sh(a, '#8a2a2a', 7);
    a.save(); a.clip(); a.beginPath(); a.ellipse(mx, my + h * .8, 24, 17, 0, 0, TAU); a.fillStyle = '#ef6f6f'; a.fill(); a.restore();
  }
  else if (mouth === 'o') { a.beginPath(); a.ellipse(mx, my + 8, 15, 20, 0, 0, TAU); sh(a, '#8a2a2a', 7); }
  else if (mouth === 'hmm') { a.beginPath(); a.moveTo(mx - 26, my + 6); a.quadraticCurveTo(mx, my - 4, mx + 26, my + 2); a.lineWidth = 8; a.stroke(); }
}

// ---------- body (shared) ----------
function body(a, C, who, p, back) {
  const { walk = 0, stride = 0, armL = .2, armR = .2, sit = 0 } = p;
  const s = Math.sin(walk) * stride, sleeve = C.top;
  if (back) { arm(a, C, 352, armL, 1, sleeve); arm(a, C, 548, -armR, 1, sleeve); }
  leg(a, C, 405, sit ? -.15 : s * .5, Math.max(0, -Math.sin(walk)) * stride * 16, sit);
  leg(a, C, 495, sit ? .15 : -s * .5, Math.max(0, Math.sin(walk)) * stride * 16, sit);
  if (who === 'girl') {
    const dress = () => { a.beginPath(); a.moveTo(380, 700); a.bezierCurveTo(350, 800, 316, 880, 300, 940); a.quadraticCurveTo(450, 990, 600, 940); a.bezierCurveTo(584, 880, 550, 800, 520, 700); a.closePath(); };
    crescent(a, dress, C.topS, back ? -24 : 24, 0, C.top); dress(); sh(a, null, LW);
    a.fillStyle = '#fff6d8'; for (const [dx, dy] of [[-60, 860], [40, 820], [80, 900], [-20, 920], [-90, 790], [10, 760]]) { a.beginPath(); a.arc(450 + dx, dy, 11, 0, TAU); a.fill(); }
    if (!back) { a.beginPath(); a.moveTo(400, 712); a.quadraticCurveTo(450, 748, 500, 712); a.lineWidth = LW2; a.strokeStyle = '#fff6d8'; a.stroke(); }
  } else {
    rr(a, 362, 860, 176, 70, 18); sh(a, C.leg, LW2);
    const tee = () => { a.beginPath(); a.moveTo(378, 700); a.bezierCurveTo(360, 760, 358, 820, 362, 880); a.quadraticCurveTo(450, 900, 538, 880); a.bezierCurveTo(542, 820, 540, 760, 522, 700); a.closePath(); };
    crescent(a, tee, C.topS, back ? -22 : 22, 0, C.top); tee(); sh(a, null, LW);
    a.save(); tee(); a.clip(); a.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) a.fillRect(340, 752 + i * 34, 220, 13); a.restore(); tee(); sh(a, null, LW);
    if (!back) { a.beginPath(); a.arc(450, 712, 34, .2, Math.PI - .2); a.lineWidth = LW2; a.strokeStyle = C.topS; a.stroke(); }
  }
  if (!back) { arm(a, C, 352, armL, 1, sleeve); arm(a, C, 548, -armR, 1, sleeve); }
}

export function drawKid(x, who, p = {}, back = false) {
  const C = LOOK[who], { mouth = 'smile', lean = 0, sit = 0 } = p;
  x.clearRect(0, 0, KW, KH);
  const W = cv(KW, KH), a = W.getContext('2d');
  a.save(); a.translate(450, FOOT); a.rotate(lean); a.translate(-450, -FOOT);
  if (sit) a.translate(0, 100);
  // girl: hair puffs behind the head (front view) / in front (back view is drawn last)
  const puffs = () => { for (const dx of [-215, 215]) { blob(a, 450 + dx, 300, 92, 88, .06, dx > 0 ? 5 : 6); crescent(a, () => blob(a, 450 + dx, 300, 92, 88, .06, dx > 0 ? 5 : 6), C.hairS, 20, 20, C.hair); blob(a, 450 + dx, 300, 92, 88, .06, dx > 0 ? 5 : 6); sh(a, null, LW); } };
  if (who === 'girl' && !back) puffs();
  body(a, C, who, p, back);
  const head = () => { a.beginPath(); a.ellipse(450, 465, 236, 218, 0, 0, TAU); };
  crescent(a, head, C.skinS, back ? -30 : 30, 24, C.skin); head(); sh(a, null, LW + 1);
  if (!back) {
    // ears
    for (const s of [-1, 1]) { a.beginPath(); a.ellipse(450 + s * 236, 490, 34, 44, 0, 0, TAU); sh(a, C.skin, LW2); }
    head(); a.save(); a.clip(); crescent(a, head, C.skinS, 30, 24, C.skin); a.restore(); head(); sh(a, null, LW + 1);
    const fx = 16;
    a.beginPath(); a.ellipse(450 + fx - 132, 560, 40, 24, 0, 0, TAU); a.fillStyle = C.cheek; a.fill();
    a.beginPath(); a.ellipse(450 + fx + 140, 560, 40, 24, 0, 0, TAU); a.fill();
    eye(a, 450 + fx - 72, 480, p); eye(a, 450 + fx + 80, 480, p);
    if (who === 'boy') { // round glasses
      a.lineWidth = 8; a.strokeStyle = '#3b4a7a';
      for (const ex of [450 + fx - 72, 450 + fx + 80]) { a.beginPath(); a.arc(ex, 484, 64, 0, TAU); a.stroke(); }
      a.beginPath(); a.moveTo(450 + fx - 8, 478); a.quadraticCurveTo(450 + fx + 4, 466, 450 + fx + 16, 478); a.stroke();
      a.fillStyle = 'rgba(200,230,255,.18)'; for (const ex of [450 + fx - 72, 450 + fx + 80]) { a.beginPath(); a.arc(ex, 484, 60, 0, TAU); a.fill(); }
    }
    a.fillStyle = C.skinS; a.beginPath(); a.ellipse(450 + fx + 4, 540, 14, 9, 0, 0, TAU); a.fill();
    mouthAt(a, 450 + fx + 4, 592, mouth);
    // hair (front)
    if (who === 'girl') {
      const fr = () => { a.beginPath(); a.moveTo(218, 470); a.bezierCurveTo(210, 300, 330, 230, 450, 232); a.bezierCurveTo(580, 232, 690, 300, 684, 470); a.bezierCurveTo(650, 380, 560, 350, 520, 340); a.quadraticCurveTo(470, 395, 380, 380); a.quadraticCurveTo(300, 380, 218, 470); a.closePath(); };
      crescent(a, fr, C.hairS, 26, 26, C.hair); fr(); sh(a, null, LW);
      a.beginPath(); a.ellipse(612, 330, 40, 24, -.4, 0, TAU); sh(a, '#ff6fa3', LW2); // hair clip
    } else {
      const R = [[260, 330, 70], [330, 262, 76], [420, 236, 80], [510, 240, 78], [590, 278, 74], [650, 345, 64], [228, 410, 52], [680, 420, 46]];
      const curls = () => { a.beginPath(); for (const [cx, cy, r] of R) { a.moveTo(cx + r, cy); a.arc(cx, cy, r, 0, TAU); } };
      a.save(); crescent(a, curls, C.hairS, 18, 22, C.hair); a.restore();
      for (const [cx, cy, r] of R) { a.beginPath(); a.arc(cx, cy, r, Math.PI * .85, Math.PI * 2.15); a.lineWidth = LW; a.strokeStyle = INK; a.stroke(); }
      a.beginPath(); a.moveTo(300, 360); a.quadraticCurveTo(420, 330, 600, 352); a.lineWidth = LW; a.stroke();
    }
  } else {
    if (who === 'girl') {
      const bk = () => { a.beginPath(); a.ellipse(450, 440, 240, 214, 0, Math.PI * 1.0, Math.PI * 2.0); a.lineTo(690, 520); a.bezierCurveTo(640, 640, 260, 640, 210, 520); a.closePath(); };
      crescent(a, bk, C.hairS, -24, 22, C.hair); bk(); sh(a, null, LW);
      puffs();
    } else {
      const bk = () => { a.beginPath(); for (let i = 0; i <= 14; i++) { const an = Math.PI + i / 14 * Math.PI, r = 238 + (i % 2) * 26; a.lineTo(450 + Math.cos(an) * r, 455 + Math.sin(an) * r * .95); } a.lineTo(690, 560); a.quadraticCurveTo(450, 660, 210, 560); a.closePath(); };
      crescent(a, bk, C.hairS, -20, 22, C.hair); bk(); sh(a, null, LW);
      for (const [cx, cy] of [[330, 380], [450, 330], [570, 390], [400, 500], [520, 520]]) { a.beginPath(); a.arc(cx, cy, 34, .3, Math.PI * 1.3); a.lineWidth = LW2; a.strokeStyle = C.hairS; a.stroke(); }
    }
  }
  a.restore();
  x.drawImage(finishCut(W, 16, { grainA: .7 }), 0, 0);
}

function dynPlane(c, h, side) {
  const t = texOf(c), w = h * c.width / c.height, ay = FOOT / KH;
  const g = new THREE.PlaneGeometry(w, h); g.translate(0, ay * h - h / 2, 0);
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, alphaToCoverage: true, roughness: .85, side });
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5, side: THREE.DoubleSide });
  return { mesh, t };
}
// H = height of the drawing canvas in metres (the kid is ~86% of it)
export function makeKid(who, H = .046) {
  const cF = cv(KW, KH), cB = cv(KW, KH);
  drawKid(cF.getContext('2d'), who, {}); drawKid(cB.getContext('2d'), who, {}, true);
  const F = dynPlane(cF, H, THREE.FrontSide), B = dynPlane(cB, H, THREE.BackSide);
  F.mesh.castShadow = true;
  const root = new THREE.Group(), body = new THREE.Group(); body.add(F.mesh, B.mesh); root.add(body);
  const shadow = blobShadow(H * .3, .5);
  let key = '';
  return {
    root, body, shadow, H, who,
    setBack(b) { F.mesh.visible = !b; B.mesh.material.side = b ? THREE.FrontSide : THREE.BackSide; },
    pose(p) {
      const k = JSON.stringify(p, (kk, v) => typeof v === 'number' ? Math.round(v * 40) / 40 : v);
      if (k === key) return; key = k;
      drawKid(cF.getContext('2d'), who, p); drawKid(cB.getContext('2d'), who, p, true); F.t.needsUpdate = B.t.needsUpdate = true;
    },
    head(v = new THREE.Vector3(), sit = 0) { return v.set(0, H * (sit ? .66 : .78), 0).applyMatrix4(body.matrixWorld); },
  };
}
