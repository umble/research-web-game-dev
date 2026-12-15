
import { drawKid, KW, KH, LOOK } from './kids.js';
import { cv, paperFill, INK } from './paper.js';
await document.fonts.load('700 40px Fredoka'); await document.fonts.load('40px "Lilita One"');
const c = document.getElementById('ov'), x = c.getContext('2d');
paperFill(x, 1080, 1920, '#f3ead6', 3, .05);
x.fillStyle = INK; x.textAlign = 'center'; x.font = '64px "Lilita One"'; x.fillText('The Living Book · model sheet', 540, 90);
const put = (who, p, back, px, py, s, label) => { const k = cv(KW, KH); drawKid(k.getContext('2d'), who, p, back); x.drawImage(k, px - KW * s / 2, py - KH * s, KW * s, KH * s); x.font = '600 26px Fredoka'; x.fillStyle = INK; x.fillText(label, px, py + 34); };
put('girl', {}, false, 200, 600, .42, 'girl · front'); put('girl', {}, true, 420, 600, .42, 'girl · back');
put('boy', {}, false, 660, 600, .42, 'boy · front'); put('boy', {}, true, 880, 600, .42, 'boy · back');
const ex = [['wonder', { eyes: 'wide', mouth: 'o', hands: 'cheeks' }], ['delight', { eyes: 'happy', mouth: 'open', armL: 2.2, armR: 2.2 }], ['thinking', { mouth: 'hmm', look: [-.6, -.7], hands: 'chin' }], ['excited', { eyes: 'happy', mouth: 'grin', armL: 1.2, armR: 1.2 }], ['surprised', { eyes: 'wide', mouth: 'open', hands: 'cheeks' }]];
ex.forEach(([n, p], i) => { put('girl', p, false, 120 + i * 210, 1060, .27, 'girl · ' + n); });
ex.forEach(([n, p], i) => { put('boy', p, false, 120 + i * 210, 1460, .27, 'boy · ' + n); });
put('girl', { sit: 1, armL: -.55, armR: -.55, eyes: 'open', look: [.4, .6] }, false, 180, 1850, .3, 'sit + read');
put('girl', { armR: 2.6, armL: .2, mouth: 'open', look: [.5, -.8] }, false, 430, 1850, .3, 'point');
put('boy', { armL: 2.4, armR: 2.4, eyes: 'happy', mouth: 'open' }, false, 680, 1850, .3, 'cheer');
put('boy', { walk: 1.2, stride: 1, armL: .7, armR: -.3 }, false, 920, 1850, .3, 'walk');
window.render = () => {}; window.DUR = 1; window.READY = true;
