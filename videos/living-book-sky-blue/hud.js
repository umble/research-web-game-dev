// 2D overlay (1080×1920): narration subtitles, kids' speech bubbles (typed), the title sign on strings. Also reports text boxes (TEXTS)
import { BUB, VO, TITLE } from './story.js';
import { clamp, seg, back, ss, lerp } from './lib.js';

const INK = '#3a2a24';
export const CPS = 26;
const SAFE_TOP = 300, SAFE_BOT = 1240;

function wrap(x, text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
// narration cues: a line with a split (VO entry [id, t0, a, offset, b]) shows in two parts
export function voCues(dur) {
  const out = [];
  for (const [id, t0, en, off, en2] of VO) {
    const end = t0 + (dur[id] || 3);
    if (en2) { out.push({ id, t0, t1: t0 + off, en, first: true, last: false }); out.push({ id: id + 'b', t0: t0 + off, t1: end, en: en2, first: false, last: true }); }
    else out.push({ id, t0, t1: end, en, first: true, last: true });
  }
  return out;
}
export function drawSubs(x, t, dur, boxes) {
  for (const { id, t0, t1, en, first, last } of voCues(dur)) {
    const a = Math.min(first ? seg(t, t0 - .15, t0 + .1) : +(t >= t0), last ? 1 - seg(t, t1 + .3, t1 + .55) : +(t < t1));
    if (a <= 0) continue;
    x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    x.font = '500 44px Fredoka'; const lines = wrap(x, en, 900), LH = 56;
    let y = SAFE_BOT - 14 - (lines.length - 1) * LH;
    x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 16;
    for (const l of lines) { x.lineWidth = 9; x.strokeStyle = 'rgba(40,24,16,.85)'; x.strokeText(l, 540, y); x.fillStyle = '#fffaf0'; x.fillText(l, 540, y); y += LH; }
    x.restore();
    if (boxes && a > .99) { const w = Math.max(...lines.map(l => { x.font = '500 44px Fredoka'; return x.measureText(l).width; })); boxes.push({ id: 'sub_' + id, text: en, x0: 540 - w / 2, y0: SAFE_BOT - 14 - 44 - (lines.length - 1) * LH, x1: 540 + w / 2, y1: SAFE_BOT - 2 }); }
  }
}

export function drawBubbles(x, t, anchors, boxes) {
  for (const [who, t0, t1, en] of BUB) {
    if (t < t0 - .05 || t > t1 + .25) continue;
    const an = anchors[who]; if (!an) continue;
    const kin = back(seg(t, t0, t0 + .22), 2.2), kout = 1 - ss(seg(t, t1, t1 + .2)), k = kin * kout;
    if (k <= 0) continue;
    const n = Math.floor(clamp((t - t0 - .12) * CPS, 0, en.length));
    x.save(); x.font = '600 50px Fredoka';
    const lines = wrap(x, en, 640), tw = Math.max(...lines.map(l => x.measureText(l).width), 200), bw = tw + 90, bh = 70 + lines.length * 60;
    const bx = clamp(an[0] - bw * .5, 40, 1040 - bw), by = clamp(an[1] - bh - 90, SAFE_TOP, SAFE_BOT - bh - 150);
    const tx = clamp(an[0], bx + 60, bx + bw - 60), tipY = Math.min(an[1] - 20, by + bh + 80);
    x.translate(tx, by + bh); x.scale(k, k); x.translate(-tx, -(by + bh));
    x.globalAlpha = clamp(kout * 1.5);
    x.fillStyle = 'rgba(40,25,15,.22)'; x.beginPath(); x.roundRect(bx + 8, by + 12, bw, bh, 46); x.fill();
    x.beginPath(); x.roundRect(bx, by, bw, bh, 46); x.moveTo(tx - 26, by + bh - 2); x.lineTo(lerp(tx, an[0], .7), tipY); x.lineTo(tx + 22, by + bh - 2);
    x.fillStyle = '#fffdf8'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.lineJoin = 'round';
    x.beginPath(); x.roundRect(bx, by, bw, bh, 46); x.stroke();
    x.beginPath(); x.moveTo(tx - 26, by + bh); x.lineTo(lerp(tx, an[0], .7), tipY); x.lineTo(tx + 22, by + bh); x.stroke();
    x.fillStyle = '#fffdf8'; x.fillRect(tx - 22, by + bh - 8, 42, 9);
    x.fillStyle = '#241814'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    let left = n;
    lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; x.fillText(s, bx + 45, by + 82 + i * 60); });
    x.restore();
    if (boxes && k > .99) boxes.push({ id: 'bub_' + who + t0, text: en, x0: bx, y0: by, x1: bx + bw, y1: by + bh });
  }
}
export function blipTimes() {
  const ev = [];
  for (const [who, t0, t1, en] of BUB) for (let i = 0; i < en.length; i++) if (/[A-Za-z!?']/.test(en[i]) && i % 2 === 0) ev.push({ t: t0 + .12 + i / CPS, type: 'blip', who });
  return ev;
}

// the episode title: a cardboard sign dropping on two strings
export function drawTitle(x, t, boxes) {
  const [t0, t1] = TITLE;
  if (t < t0 || t > t1 + .6) return;
  const kin = seg(t, t0, t0 + .7), kout = seg(t, t1, t1 + .5);
  const drop = (1 - back(kin, 1.4)) * -560 - ss(kout) * 760, sw = Math.sin((t - t0) * 3.2) * .035 * (1 - kin * .6) * (1 - kout);
  const cy = 470;
  x.save(); x.translate(540, cy + drop); x.rotate(sw);
  x.strokeStyle = '#6b5a4a'; x.lineWidth = 3; x.beginPath(); x.moveTo(-330, -80); x.lineTo(-330, -700); x.moveTo(330, -80); x.lineTo(330, -700); x.stroke();
  const w = 860, h = 270;
  x.fillStyle = 'rgba(40,25,15,.25)'; x.beginPath(); x.roundRect(-w / 2 + 12, -h / 2 + 16, w, h, 24); x.fill();
  x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24, 30); x.fill();
  x.fillStyle = '#f4e6c8'; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 24); x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
  x.fillStyle = '#3d9be0'; x.beginPath(); x.moveTo(-250, -h / 2 - 34); x.lineTo(250, -h / 2 - 34); x.lineTo(228, -h / 2 + 4); x.lineTo(250, -h / 2 + 42); x.lineTo(-250, -h / 2 + 42); x.lineTo(-228, -h / 2 + 4); x.closePath(); x.fill(); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.font = '40px "Lilita One"'; x.fillStyle = '#fffaf0'; x.fillText('The Living Book · 1', 0, -h / 2 + 4);
  x.font = '92px "Lilita One"'; x.lineWidth = 13; x.strokeStyle = INK;
  x.strokeText('Why Is the Sky', 0, -12); x.fillStyle = '#ffcf3f'; x.fillText('Why Is the Sky', 0, -12);
  x.strokeText('Blue?', 0, 82); x.fillStyle = '#7cc6ef'; x.fillText('Blue?', 0, 82);
  x.restore();
  if (boxes && kin >= 1 && kout <= 0) boxes.push({ id: 'title', text: 'Why Is the Sky Blue?', x0: 540 - w / 2, y0: cy + drop - h / 2 - 40, x1: 540 + w / 2, y1: cy + drop + h / 2 });
}
