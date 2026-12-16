// 2D model sheet (?sheet2d=1): the real-world kids, flat cartoon
import { drawKid2d } from './kids2d.js';
await document.fonts.load('56px "Lilita One"'); await document.fonts.load('600 26px Fredoka');
const c = document.getElementById('ov'), x = c.getContext('2d');
window.render = () => {
  x.fillStyle = '#e9e4dc'; x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = '#3a2a24'; x.textAlign = 'center'; x.font = '52px "Lilita One"'; x.fillText('The Living Book · real-world kids (chibi)', 540, 80);
  const lab = (t, X, Y) => { x.font = '600 26px Fredoka'; x.fillStyle = '#3a2a24'; x.fillText(t, X, Y); };
  // front + back, hands on hips (as the reference)
  drawKid2d(x, 'girl', { hipsHands: 1 }, 170, 640, .5); lab('girl · front', 170, 690);
  drawKid2d(x, 'boy', { hipsHands: 1 }, 420, 640, .5); lab('boy · front', 420, 690);
  drawKid2d(x, 'girl', { back: 1, hipsHands: 1 }, 670, 640, .5); lab('girl · back', 670, 690);
  drawKid2d(x, 'boy', { back: 1, hipsHands: 1 }, 920, 640, .5); lab('boy · back', 920, 690);
  // expressions (head and shoulders)
  const ex = [['puzzled', { mouth: 'hmm', puzzled: 1, tilt: .12, look: [.6, -.6], chin: 1 }], ['delight', { eyes: 'happy', mouth: 'grin' }], ['wonder', { eyes: 'wide', mouth: 'o', look: [0, -.8] }], ['excited', { eyes: 'open', mouth: 'open', cheer: 1 }]];
  const row = (who, Y) => ex.forEach(([n, p], i) => { x.save(); x.beginPath(); x.rect(i * 270 + 10, Y - 330, 250, 330); x.clip(); drawKid2d(x, who, p, i * 270 + 135, Y + 262, .56); x.restore(); lab(who + ' · ' + n, i * 270 + 135, Y + 34); });
  row('girl', 1080); row('boy', 1470);
  // actions
  drawKid2d(x, 'girl', { back: 1, tilt: -.1 }, 135, 1850, .3); lab('look out window', 135, 1890);
  drawKid2d(x, 'girl', { flip: .35, back: 1 }, 350, 1850, .3); lab('turning', 350, 1890);
  drawKid2d(x, 'boy', { walk: 1.3, stride: 1, mouth: 'grin' }, 560, 1850, .3); lab('walk', 560, 1890);
  drawKid2d(x, 'boy', { point: 1, eyes: 'happy', mouth: 'grin', look: [-1, 0] }, 800, 1850, .3); lab('point', 800, 1890);
  drawKid2d(x, 'girl', { cheer: 1, eyes: 'happy', mouth: 'open' }, 990, 1850, .3); lab('cheer', 990, 1890);
};
window.DUR = 1; window.render(0); window.READY = true;
