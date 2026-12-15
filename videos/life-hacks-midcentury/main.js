// Page contract: window.READY, window.render(t), window.DUR, window.EV, window.TEXTS(t)
import { textures } from './engine/toon.js';
const Q = new URLSearchParams(location.search);
const cv = document.getElementById('c');
cv.width = innerWidth || 1080; cv.height = innerHeight || 1920;
const g = cv.getContext('2d');
await Promise.all(['700 80px Oleo', '400 80px Oleo', '80px Slab', '400 40px Jost', '500 40px Jost', '600 40px Jost', '700 40px Jost'].map(f => document.fonts.load(f)));
textures();
const lang = Q.get('lang') || 'en';
let durs = {}; try { durs = await (await fetch(lang === 'en' ? 'voices/dur.json' : `voices_${lang}/dur.json`)).json(); } catch (e) {}
const film = await import('./film.js');
film.setup(durs, lang);
window.DUR = film.DUR; window.EV = film.events(); window.SRT = film.srtCues();
const sx = cv.width / 1080, sy = cv.height / 1920;
window.render = async t => {
  g.setTransform(sx, 0, 0, sy, 0, 0);
  if (Q.get('test') === 'sheet') { (await import('./sheet.js')).drawSheet(g, t); return; }
  film.renderFilm(g, t, Q);
};
const scratch = new OffscreenCanvas(1080, 1920).getContext('2d');
window.TEXTS = t => film.texts(scratch, t).map(r => ({ ...r, x0: r.x0 * sx, x1: r.x1 * sx, y0: r.y0 * sy, y1: r.y1 * sy }));
window.READY = true;
