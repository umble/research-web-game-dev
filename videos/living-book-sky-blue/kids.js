// The two curious kids (no names in episode 1): cut-paper actors, front + back drawings, redrawn when the pose changes
import * as THREE from 'three';
import { TAU, clamp } from './lib.js';
import { cv, finishCut, sh, blob, crescent, INK, rr } from './paper.js';
import { texOf } from './book.js';
import { blobShadow } from './cutmesh.js';

export const KW = 900, KH = 1160, FOOT = 1090;
const LW = 9, LW2 = 6;
export const LOOK = {
  girl: { skin: '#ffe0c4', skinS: '#f3c3a0', hair: '#9a5f34', hairS: '#7a4422', top: '#f7a8c4', topS: '#e886a8', dress: '#b48ae0', dressS: '#9468c8', shoe: '#f48fb1', cheek: 'rgba(255,120,130,.5)' },
  boy: { skin: '#ffe0c4', skinS: '#f3c3a0', hair: '#9a5f34', hairS: '#7a4422', top: '#ffd84a', topS: '#e8b82a', leg: '#4a8fe0', legS: '#356fc0', shoe: '#4a8fe0', cheek: 'rgba(255,120,130,.5)' },
};
// pose presets for hand-to-face expressions (drawn in front of the head)
const HANDS = { cheeks: [3.02, 2.82], chin: [.15, -2.49] };

function leg(a, C, hx, ang, lift, sit) {
  a.save(); a.translate(hx, sit ? 900 : 930); a.rotate(ang);
  if (sit) {
    rr(a, -28, -10, 56, 64, 24); sh(a, C.skin, LW2);
    rr(a, -28, 34, 56, 24, 10); sh(a, '#ffffff', LW2);
    blob(a, 0, 76, 50, 26, .03, 3); sh(a, C.shoe, LW2 + 1);
  } else {
    rr(a, -24, -10, 48, 112 - lift, 20); sh(a, C.skin, LW2);
    rr(a, -26, 70 - lift, 52, 32, 10); sh(a, '#ffffff', LW2);
    blob(a, 12, 112 - lift, 54, 30, .03, 3); sh(a, C.shoe, LW2 + 1);
    a.beginPath(); a.moveTo(-20, 110 - lift); a.lineTo(46, 110 - lift); a.lineWidth = 7; a.strokeStyle = '#ffffff'; a.stroke();
  }
  a.restore();
}
function arm(a, C, sx, ang, side, sleeve) {
  a.save(); a.translate(sx, 742); a.rotate(ang * side);
  rr(a, -21, -10, 42, 150, 21); sh(a, C.skin, LW2);
  rr(a, -27, -16, 54, 60, 22); sh(a, sleeve, LW2);
  a.beginPath(); a.arc(0, 154, 31, 0, TAU); sh(a, C.skin, LW2);
  a.restore();
}
function eye(a, ex, ey, p, scale = 1) {
  const { blink = 0, eyes = 'open', look = [0, 0] } = p;
  a.strokeStyle = INK; a.lineCap = 'round';
  if (eyes === 'happy') { a.beginPath(); a.moveTo(ex - 28, ey + 8); a.quadraticCurveTo(ex, ey - 40, ex + 28, ey + 8); a.lineWidth = 12; a.stroke(); return; }
  if (eyes === 'closed' || blink > .85) { a.beginPath(); a.moveTo(ex - 26, ey + 4); a.quadraticCurveTo(ex, ey + 18, ex + 26, ey + 4); a.lineWidth = 11; a.stroke(); return; }
  const big = (eyes === 'wide' ? 1.15 : 1) * scale, ry = 54 * big * (1 - blink * .9), rx = 34 * big;
  a.beginPath(); a.ellipse(ex + look[0] * 10, ey + look[1] * 12, rx, ry, 0, 0, TAU); a.fillStyle = '#3a2420'; a.fill();
  if (ry > 18) {
    a.beginPath(); a.ellipse(ex + look[0] * 10 - 9, ey + look[1] * 12 - ry * .38, 13 * big, 17 * big, -.2, 0, TAU); a.fillStyle = '#fff'; a.fill();
    a.beginPath(); a.ellipse(ex + look[0] * 10 + 10, ey + look[1] * 12 + ry * .4, 6, 8, 0, 0, TAU); a.fill();
  }
}
function mouthAt(a, mx, my, mouth) {
  a.lineCap = 'round'; a.strokeStyle = INK;
  if (mouth === 'smile') { a.beginPath(); a.moveTo(mx - 26, my - 4); a.quadraticCurveTo(mx, my + 22, mx + 26, my - 4); a.lineWidth = 8; a.stroke(); }
  else if (mouth === 'open' || mouth === 'grin') {
    const h = mouth === 'grin' ? 30 : 42; a.beginPath(); a.moveTo(mx - 34, my - 8); a.quadraticCurveTo(mx, my + h * 1.5, mx + 34, my - 8); a.closePath(); sh(a, '#8a2a2a', 7);
    a.save(); a.clip(); a.beginPath(); a.ellipse(mx, my + h * .8, 20, 15, 0, 0, TAU); a.fillStyle = '#ef6f6f'; a.fill(); a.restore();
  }
  else if (mouth === 'o') { a.beginPath(); a.ellipse(mx, my + 8, 14, 18, 0, 0, TAU); sh(a, '#8a2a2a', 7); }
  else if (mouth === 'hmm') { a.beginPath(); a.moveTo(mx - 22, my + 6); a.quadraticCurveTo(mx, my - 4, mx + 22, my + 2); a.lineWidth = 8; a.stroke(); }
}

// ---------- body ----------
function body(a, C, who, p, back, armsNow) {
  const { walk = 0, stride = 0, sit = 0 } = p;
  const s = Math.sin(walk) * stride;
  if (back) armsNow();
  leg(a, C, 408, sit ? -.15 : s * .5, Math.max(0, -Math.sin(walk)) * stride * 16, sit);
  leg(a, C, 492, sit ? .15 : -s * .5, Math.max(0, Math.sin(walk)) * stride * 16, sit);
  if (who === 'girl') {
    // pink tee torso, lilac pinafore (skirt + bib + straps) with a yellow star
    const tee = () => { a.beginPath(); a.moveTo(384, 700); a.bezierCurveTo(368, 760, 366, 810, 370, 850); a.lineTo(530, 850); a.bezierCurveTo(534, 810, 532, 760, 516, 700); a.closePath(); };
    crescent(a, tee, C.topS, back ? -18 : 18, 0, C.top); tee(); sh(a, null, LW);
    const skirt = () => { a.beginPath(); a.moveTo(372, 800); a.bezierCurveTo(350, 860, 320, 910, 308, 950); a.quadraticCurveTo(450, 990, 592, 950); a.bezierCurveTo(580, 910, 550, 860, 528, 800); a.closePath(); };
    crescent(a, skirt, C.dressS, back ? -22 : 22, 0, C.dress); skirt(); sh(a, null, LW);
    if (!back) {
      rr(a, 398, 752, 104, 62, 12); sh(a, C.dress, LW2);
      for (const [x0, x1] of [[404, 396], [496, 504]]) { a.beginPath(); a.moveTo(x0, 760); a.lineTo(x1, 702); a.lineWidth = 16; a.strokeStyle = INK; a.stroke(); a.lineWidth = 9; a.strokeStyle = C.dress; a.stroke(); }
      star(a, 450, 784, 20, '#ffd84a');
    } else {
      for (const [x0, x1] of [[400, 500], [500, 400]]) { a.beginPath(); a.moveTo(x0, 702); a.lineTo(x1, 806); a.lineWidth = 18; a.strokeStyle = INK; a.stroke(); a.lineWidth = 11; a.strokeStyle = C.dress; a.stroke(); }
    }
  } else {
    rr(a, 364, 850, 172, 78, 18); sh(a, C.leg, LW2);
    a.beginPath(); a.moveTo(450, 870); a.lineTo(450, 926); a.lineWidth = LW2; a.strokeStyle = C.legS; a.stroke();
    const tee = () => { a.beginPath(); a.moveTo(380, 700); a.bezierCurveTo(362, 760, 360, 820, 364, 872); a.quadraticCurveTo(450, 890, 536, 872); a.bezierCurveTo(540, 820, 538, 760, 520, 700); a.closePath(); };
    crescent(a, tee, C.topS, back ? -22 : 22, 0, C.top); tee(); sh(a, null, LW);
    a.save(); tee(); a.clip(); a.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 4; i++) a.fillRect(340, 748 + i * 34, 220, 12); a.restore(); tee(); sh(a, null, LW);
    if (!back) { a.beginPath(); a.arc(450, 708, 30, .25, Math.PI - .25); a.lineWidth = LW2; a.strokeStyle = C.topS; a.stroke(); }
  }
  if (!back && !p.hands) armsNow();
}
function star(a, cx, cy, r, col) { a.beginPath(); for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + k / 10 * TAU, rr2 = k % 2 ? r * .45 : r; a.lineTo(cx + Math.cos(an) * rr2, cy + Math.sin(an) * rr2); } a.closePath(); sh(a, col, 4); }

// girl hair pieces
function pigtails(a, C) {
  for (const s of [-1, 1]) {
    const tail = () => { a.beginPath(); a.moveTo(450 + s * 190, 360); a.bezierCurveTo(450 + s * 330, 380, 450 + s * 300, 520, 450 + s * 330, 600); a.bezierCurveTo(450 + s * 350, 680, 450 + s * 280, 760, 450 + s * 300, 790); a.bezierCurveTo(450 + s * 250, 780, 450 + s * 200, 700, 450 + s * 230, 620); a.bezierCurveTo(450 + s * 250, 540, 450 + s * 190, 480, 450 + s * 200, 400); a.closePath(); };
    crescent(a, tail, C.hairS, s * 18, 18, C.hair); tail(); sh(a, null, LW);
    a.beginPath(); a.moveTo(450 + s * 270, 470); a.quadraticCurveTo(450 + s * 300, 560, 450 + s * 270, 640); a.lineWidth = LW2; a.strokeStyle = C.hairS; a.stroke();
  }
}
function bows(a) {
  for (const s of [-1, 1]) {
    const cx = 450 + s * 214, cy = 345;
    for (const d of [-1, 1]) { a.beginPath(); a.moveTo(cx, cy); a.bezierCurveTo(cx + d * 120, cy - 110, cx + d * 135, cy + 70, cx, cy); sh(a, '#f48fb1', LW2 + 1); a.beginPath(); a.moveTo(cx + d * 14, cy); a.quadraticCurveTo(cx + d * 60, cy - 20, cx + d * 80, cy - 30); a.lineWidth = 5; a.strokeStyle = '#e06a98'; a.stroke(); }
    for (const d of [-1, 1]) { a.beginPath(); a.moveTo(cx, cy + 8); a.lineTo(cx + d * 40, cy + 70); a.lineTo(cx + d * 14, cy + 66); a.closePath(); sh(a, '#f48fb1', LW2); }
    a.beginPath(); a.ellipse(cx, cy, 22, 26, 0, 0, TAU); sh(a, '#f06292', LW2);
  }
}
function spikyPath(a, cx, cy, rx, ry, a0, a1, n, amp, seed) {
  for (let i = 0; i <= n; i++) { const an = a0 + (a1 - a0) * i / n, r = i % 2 ? 1 : 1 + amp * (0.7 + .3 * Math.sin(i * 2.3 + seed)); a.lineTo(cx + Math.cos(an) * rx * r, cy + Math.sin(an) * ry * r); }
}

export function drawKid(x, who, p = {}, back = false) {
  const C = LOOK[who], { mouth = 'smile', lean = 0, sit = 0, armL = .2, armR = .2 } = p;
  x.clearRect(0, 0, KW, KH);
  const W = cv(KW, KH), a = W.getContext('2d');
  a.save(); a.translate(450, FOOT); a.rotate(lean); a.translate(-450, -FOOT);
  if (sit) a.translate(0, 100);
  const sleeve = C.top;
  const armsNow = (h = null) => { const [l, r] = h ? HANDS[h] : [armL, armR]; arm(a, C, 352, h === 'chin' ? armL : l, 1, sleeve); arm(a, C, 548, -r, 1, sleeve); };
  if (who === 'girl' && !back) pigtails(a, C);
  body(a, C, who, p, back, () => armsNow());
  const head = () => { a.beginPath(); a.ellipse(450, 470, 230, 214, 0, 0, TAU); };
  if (!back) for (const s of [-1, 1]) { a.beginPath(); a.ellipse(450 + s * 228, 500, 32, 42, 0, 0, TAU); sh(a, C.skin, LW2); }
  crescent(a, head, C.skinS, back ? -28 : 28, 22, C.skin); head(); sh(a, null, LW + 1);
  if (!back) {
    const fx = 8;
    a.beginPath(); a.ellipse(450 + fx - 128, 574, 38, 22, 0, 0, TAU); a.fillStyle = C.cheek; a.fill();
    a.beginPath(); a.ellipse(450 + fx + 132, 574, 38, 22, 0, 0, TAU); a.fill();
    eye(a, 450 + fx - 78, 500, p); eye(a, 450 + fx + 82, 500, p);
    a.fillStyle = C.skinS; a.beginPath(); a.ellipse(450 + fx + 2, 560, 10, 7, 0, 0, TAU); a.fill();
    mouthAt(a, 450 + fx + 2, 604, mouth);
    if (who === 'girl') {
      const cap = () => { a.beginPath(); a.moveTo(222, 500); a.bezierCurveTo(196, 300, 330, 228, 456, 230); a.bezierCurveTo(600, 232, 712, 320, 680, 500); a.bezierCurveTo(660, 420, 610, 380, 560, 360); a.bezierCurveTo(520, 410, 430, 420, 360, 392); a.bezierCurveTo(320, 410, 280, 430, 250, 470); a.closePath(); };
      crescent(a, cap, C.hairS, 24, 24, C.hair); cap(); sh(a, null, LW);
      a.beginPath(); a.moveTo(470, 250); a.quadraticCurveTo(500, 320, 470, 390); a.lineWidth = LW2; a.strokeStyle = C.hairS; a.stroke();
      bows(a);
    } else {
      const mop = () => { a.beginPath(); a.moveTo(214, 500); spikyPath(a, 450, 470, 248, 250, Math.PI * .95, Math.PI * 2.05, 16, .14, 1); a.lineTo(690, 470);
        // fringe: jagged tufts across the forehead
        a.lineTo(640, 370); a.lineTo(600, 410); a.lineTo(560, 352); a.lineTo(510, 405); a.lineTo(470, 345); a.lineTo(420, 400); a.lineTo(380, 350); a.lineTo(330, 410); a.lineTo(290, 370); a.lineTo(250, 440); a.closePath(); };
      crescent(a, mop, C.hairS, 22, 24, C.hair); mop(); sh(a, null, LW);
      for (const [x0, y0, x1, y1] of [[380, 280, 420, 320], [500, 270, 520, 320], [300, 330, 330, 360], [600, 310, 610, 350]]) { a.beginPath(); a.moveTo(x0, y0); a.lineTo(x1, y1); a.lineWidth = LW2; a.strokeStyle = C.hairS; a.stroke(); }
    }
    if (p.hands) armsNow(p.hands);
  } else {
    if (who === 'girl') {
      const bk = () => { a.beginPath(); a.ellipse(450, 462, 236, 222, 0, Math.PI * .95, Math.PI * 2.05); a.bezierCurveTo(690, 600, 600, 660, 450, 660); a.bezierCurveTo(300, 660, 210, 600, 214, 500); a.closePath(); };
      crescent(a, bk, C.hairS, -24, 22, C.hair); bk(); sh(a, null, LW);
      a.beginPath(); a.moveTo(450, 250); a.lineTo(450, 640); a.lineWidth = LW2; a.strokeStyle = C.hairS; a.stroke();
      pigtails(a, C); bows(a);
    } else {
      const bk = () => { a.beginPath(); spikyPath(a, 450, 470, 250, 250, Math.PI * .9, Math.PI * 2.1, 18, .15, 3); a.lineTo(680, 600); spikyPath(a, 450, 600, 230, 60, 0, Math.PI, 10, .25, 5); a.closePath(); };
      crescent(a, bk, C.hairS, -20, 22, C.hair); bk(); sh(a, null, LW);
      for (const [cx, cy] of [[340, 380], [450, 320], [560, 390], [400, 520], [520, 530]]) { a.beginPath(); a.moveTo(cx - 30, cy + 20); a.lineTo(cx, cy - 20); a.lineTo(cx + 20, cy + 24); a.lineWidth = LW2; a.strokeStyle = C.hairS; a.stroke(); }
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
