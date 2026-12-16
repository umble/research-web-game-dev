// The Living Book · Episode 1 "Why Is the Sky Blue?" — scene, choreography, camera, sound events, render(t)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, lerp, seg, ss, eio, eo, back, TAU, mulberry, track } from './lib.js';
import * as A from './art.js';
import * as Pr from './props.js';
import { cv, paperFill, INK } from './paper.js';
import { makeBook, texOf, BW, BD, PG } from './book.js';
import { pages, buildSets, buildSlats, updatePops, updateHangers, riseOf, RISE, FOLD } from './sets.js';
import { cutMesh, particles } from './cutmesh.js';
import { makePost } from './post.js';
import { makeKid } from './kids.js';
import { VO, BUB, DUR, TURNS, CLOSE, HIT, BEAT } from './story.js';
import * as HUD from './hud.js';

const Q = new URLSearchParams(location.search), NOSUBS = Q.has('nosubs');
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const ov = document.getElementById('ov'), OX = ov.getContext('2d');
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W / H, .002, 30);
const post = makePost(renderer, scene, cam, W, H);

// ---------- assets ----------
for (const f of ['500 44px Fredoka', '600 50px Fredoka', '700 40px Fredoka', '40px "Lilita One"', 'italic 40px "IM Fell English"', '40px "IM Fell English"']) await document.fonts.load(f, 'Aa');
const DURS = await (await fetch('voices/dur.json')).json();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
// the real room, painted: warm wall, a window with a blue sky, shelves, a rug (seen blurred behind the desk)
function roomPanorama() {
  const w = 4096, h = 2048, c = cv(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6e5a4c'); g.addColorStop(.35, '#b99a7c'); g.addColorStop(.62, '#c8a988'); g.addColorStop(.66, '#5a3f2e'); g.addColorStop(1, '#3a2a20'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  // window (behind the book: the camera faces -z, which is u≈.75 of the panorama in three's mapping)
  const win = (cx, cy, ww, hh) => { const s = x.createLinearGradient(0, cy - hh / 2, 0, cy + hh / 2); s.addColorStop(0, '#3f97de'); s.addColorStop(1, '#bfe6fa'); x.fillStyle = '#efe4d4'; x.fillRect(cx - ww / 2 - 40, cy - hh / 2 - 40, ww + 80, hh + 80); x.fillStyle = s; x.fillRect(cx - ww / 2, cy - hh / 2, ww, hh); x.fillStyle = 'rgba(255,255,255,.9)'; for (let k = 0; k < 4; k++) { x.beginPath(); x.ellipse(cx - ww * .15 + k * 70, cy - hh * .1 - Math.sin(k / 3 * Math.PI) * 40, 80, 50, 0, 0, TAU); x.fill(); } x.fillStyle = '#efe4d4'; x.fillRect(cx - 18, cy - hh / 2, 36, hh); x.fillRect(cx - ww / 2, cy - 14, ww, 28); };
  win(w * .75, h * .4, 900, 620);
  // shelves with books (behind the camera, seen in the reverse shot: u≈.25)
  const R = mulberry(5), cols = ['#a8413a', '#3d6d9e', '#c9a03a', '#4f8a4a', '#7a4a8a', '#c96a3a'];
  for (let r = 0; r < 3; r++) { const y = h * (.3 + r * .1); x.fillStyle = '#6b4a30'; x.fillRect(w * .12, y, w * .3, 22); let px = w * .125; while (px < w * .41) { const bw = 26 + R() * 30, bh = 110 + R() * 70; x.fillStyle = cols[(R() * cols.length) | 0]; x.fillRect(px, y - bh, bw, bh); px += bw + 4; } }
  // a framed picture and a warm floor lamp glow
  x.fillStyle = '#e8d8b8'; x.fillRect(w * .52, h * .3, 260, 200); x.fillStyle = '#7ab0c8'; x.fillRect(w * .52 + 20, h * .3 + 20, 220, 160);
  const lg = x.createRadialGradient(w * .02, h * .35, 0, w * .02, h * .35, 500); lg.addColorStop(0, 'rgba(255,214,150,.8)'); lg.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = lg; x.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
scene.background = roomPanorama(); scene.backgroundBlurriness = .12;

const tl = new THREE.TextureLoader(), AS = '/core/assets/polyhaven/';
const wt = n => { const t = tl.load(`${AS}walnut_${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 1.4); t.anisotropy = 8; return t; };
const wdiff = wt('diff'); wdiff.colorSpace = THREE.SRGBColorSpace;
const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, .04, 1.7), new THREE.MeshStandardMaterial({ map: wdiff, normalMap: wt('nor'), roughnessMap: wt('rough'), color: '#c9a88a', envMapIntensity: .8 }));
desk.position.set(0, -.02, .25); desk.receiveShadow = true; scene.add(desk);
const gl = new GLTFLoader();
async function prop(name, x, z, s, ry) { const m = (await gl.loadAsync(`${AS}${name}/${name}.gltf`)).scene; m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = ry; m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(m); return m; }
const lamp = await prop('desk_lamp_arm_01', -.347, .51, .55, -.76);
lamp.traverse(o => { if (o.isMesh) o.castShadow = false; if (o.isMesh && o.material.name.includes('light')) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#ffd9a0'); o.material.emissiveIntensity = 6; } });
const tea = await prop('tea_set_01', 0, 0, 1, 0);
{ const keep = { tea_set_01_teapot_01: [.5, .16, .5], tea_set_01_teapot_01_lid: [.5, .16, .5], tea_set_01_cup_small_01: [.34, .5, 2.2], tea_set_01_saucer_circular_04: [.34, .5, 0] }, dead = [];
  tea.traverse(o => { if (!o.name.startsWith('tea_set_01_')) return; const k = keep[o.name]; if (!k) dead.push(o); else { o.position.x = k[0]; o.position.z = k[1]; o.rotation.y = k[2]; if (o.name.includes('cup_small')) o.position.y += .012; } });
  dead.forEach(o => o.parent && o.parent.remove(o)); }
{ // a pencil
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.0038, .0038, .15, 6), M('#3d9be0')), wood = new THREE.Mesh(new THREE.CylinderGeometry(.0038, .0008, .018, 6), M('#e8c79a')), eras = new THREE.Mesh(new THREE.CylinderGeometry(.0039, .0039, .012, 12), M('#e88a8a'));
  wood.position.y = .084; eras.position.y = -.081; g.add(body, wood, eras); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.rotation.set(0, .4, Math.PI / 2); g.position.set(.27, .0038, .38); scene.add(g);
}

// ---------- the book ----------
function coverArt() {
  const w = 2048, h = Math.round(2048 * BD / BW), c = cv(w, h), x = c.getContext('2d'), m = cv(w, h), y = m.getContext('2d');
  x.fillStyle = '#2f5aa0'; x.fillRect(0, 0, w, h);
  const R = mulberry(3);
  for (let i = 0; i < h; i += 3) { x.fillStyle = `rgba(0,0,0,${.05 + R() * .07})`; x.fillRect(0, i, w, 1.2); }
  for (let i = 0; i < w; i += 3) { x.fillStyle = `rgba(255,255,255,${.02 + R() * .04})`; x.fillRect(i, 0, 1.2, h); }
  y.fillStyle = 'rgb(0,235,0)'; y.fillRect(0, 0, w, h);
  const GOLD = '#e8bd5c', both = fn => { x.save(); fn(x, GOLD); x.restore(); y.save(); fn(y, 'rgb(0,90,255)'); y.restore(); };
  both((k, col) => { k.strokeStyle = col; k.lineWidth = 10; k.strokeRect(90, 90, w - 180, h - 180); k.lineWidth = 4; k.strokeRect(120, 120, w - 240, h - 240); });
  both((k, col) => { k.fillStyle = col; k.textAlign = 'center'; k.font = '150px "Lilita One"'; k.fillText('The', w * .5, h * .3); k.font = '250px "Lilita One"'; k.fillText('Living Book', w * .5, h * .53); k.font = 'italic 80px "IM Fell English"'; k.fillText('~ every page is a door ~', w * .5, h * .68); });
  both((k, col) => { k.strokeStyle = col; k.lineWidth = 12; k.beginPath(); k.arc(w * .5, h * .83, 70, 0, TAU); k.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.beginPath(); k.moveTo(w * .5 + Math.cos(a) * 95, h * .83 + Math.sin(a) * 95); k.lineTo(w * .5 + Math.cos(a) * 125, h * .83 + Math.sin(a) * 125); k.stroke(); } });
  return { c, m };
}
const book = makeBook(coverArt());
scene.add(book.root);
const P = pages(), PT = {}; for (const k in P) PT[k] = texOf(P[k]);
const SPREAD = [{ sky: PT.sky0, ground: PT.ground0 }, { sky: PT.sky1, ground: PT.ground1 }, { sky: PT.sky2, ground: PT.ground2 }, { sky: PT.sky3, ground: PT.ground3 }, { sky: PT.sky0, ground: PT.ground0 }];
const { L: POPS, H: HANG, ex: EX, PP } = buildSets(book);
const SLATS = buildSlats(book, PT.sky2, PT.sky2blue);

// ---------- the kids + the little book they read ----------
const girl = makeKid('girl'), boy = makeKid('boy');
for (const k of [girl, boy]) { book.stage.add(k.root); book.stage.add(k.shadow); }
const MB = (() => {   // little open book lying on the rug, spine along z
  const g = new THREE.Group(), pw = .013, pd = .018, tilt = .2;
  const pageTex = (() => { const c = cv(256, 360), x = c.getContext('2d'); paperFill(x, 256, 360, '#fffaf0', 5, .03); x.strokeStyle = 'rgba(90,80,70,.45)'; x.lineWidth = 5; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(30, 60 + i * 30); x.lineTo(226 - (i % 3) * 30, 60 + i * 30); x.stroke(); } x.fillStyle = '#7cc6ef'; x.beginPath(); x.arc(128, 300, 30, 0, TAU); x.fill(); return texOf(c); })();
  const mat = new THREE.MeshStandardMaterial({ map: pageTex, roughness: .9, emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0, side: THREE.DoubleSide });
  const cover = new THREE.MeshStandardMaterial({ color: '#d8423a', roughness: .7 });
  for (const s of [-1, 1]) {
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), mat); pg.rotation.x = -Math.PI / 2; const hold = new THREE.Group(); hold.add(pg); pg.position.x = s * pw / 2; hold.rotation.z = -s * tilt; hold.position.y = .0016; g.add(hold);
    const cb = new THREE.Mesh(new THREE.BoxGeometry(pw + .001, .0012, pd + .001), cover); cb.position.set(s * (pw / 2 + .0002), .0006, 0); cb.rotation.z = -s * tilt * .9; g.add(cb);
    const blk = new THREE.Mesh(new THREE.BoxGeometry(pw, .0012, pd), new THREE.MeshStandardMaterial({ color: '#efe6d2' })); blk.position.set(s * pw / 2, .0012, 0); blk.rotation.z = -s * tilt * .95; g.add(blk);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(0, 0, .19); book.stage.add(g);
  return { g, mat };
})();

// ---------- lights ----------
const lampHead = new THREE.Vector3(-.28, .375, .44);
const spot = new THREE.SpotLight('#fff0dc', 0, 3, .75, .55, 2); spot.position.copy(lampHead); spot.target.position.set(.02, 0, .2);
spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -.00006; spot.shadow.normalBias = .0004; spot.shadow.radius = 5; spot.shadow.camera.near = .05; spot.shadow.camera.far = 2;
scene.add(spot, spot.target);
const sun = new THREE.DirectionalLight('#fff3e0', 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.00008; sun.shadow.normalBias = .0003; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -.3, right: .3, top: .35, bottom: -.3, near: .1, far: 3 }); sun.target.position.set(0, .05, .12); scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#cfe6ff', '#caa27a', 0); scene.add(hemi);
const glowL = new THREE.PointLight('#ffcf80', 0, .12, 2); glowL.position.set(0, PG + .012, .19); scene.add(glowL);

// ---------- particles ----------
function spriteTex(fn, n = 64) { const c = cv(n, n), x = c.getContext('2d'); fn(x, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glowTex = spriteTex((x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
const starTex = spriteTex((x, n) => { x.translate(n / 2, n / 2); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? n * .1 : n * .48; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); }, 128);
const puffTex = spriteTex((x, n) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, g = x.createRadialGradient(n / 2 + Math.cos(a) * n * .15, n / 2 + Math.sin(a) * n * .15, 0, n / 2 + Math.cos(a) * n * .15, n / 2 + Math.sin(a) * n * .15, n * .3); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); } }, 128);
const quad = new THREE.PlaneGeometry(1, 1);
const addMat = (map, col) => new THREE.MeshBasicMaterial({ map, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const camQ = new THREE.Quaternion();
const billboard = fn => (i, t) => { const p = fn(i, t); if (p) { const e = new THREE.Euler().setFromQuaternion(camQ); p.rx = e.x; p.ry = e.y; p.rz = e.z + (p.spin || 0); } return p; };
const PS = [], addP = (p, parent = book.stage) => { parent.add(p); PS.push(p); return p; };
// dust in the lamp light (world)
addP(particles(quad, addMat(glowTex, new THREE.Color(1.2, 1.0, .75)), 70, billboard((i, t) => {
  const on = Math.max(seg(t, 4.6, 5.2) * (1 - seg(t, 7.3, 7.6)), seg(t, CLOSE[0], CLOSE[1])); if (on <= 0) return null;
  const R = mulberry(i * 7 + 1), x = lerp(-.3, .3, R()) + Math.sin(t * .3 + i) * .02, y = .02 + ((R() * .38 + t * (.004 + R() * .006)) % .38), z = lerp(.15, .8, R()) + Math.cos(t * .23 + i) * .02;
  return { x, y, z, s: (.002 + R() * .003) * on * (.5 + .5 * Math.sin(t * 1.3 + i * 2)) };
})), scene);
// sparkles rising out of the little book (book glow)
const glowOn = t => Math.max(.25 * (1 - seg(t, 2.5, 4.5)), seg(t, 10.0, 10.8)) * (1 - seg(t, TURNS[0][0], TURNS[0][0] + .1));
addP(particles(quad, addMat(starTex, new THREE.Color(2.4, 1.9, .9)), 60, billboard((i, t) => {
  const on = glowOn(t); if (on <= 0) return null;
  const R = mulberry(i * 13 + 5), per = 1.2 + R(), k = ((t + R() * per) % per) / per;
  return { x: (R() - .5) * .02 + Math.sin(k * 6 + i) * .003, y: .002 + k * (.03 + R() * .03), z: .19 + (R() - .5) * .016, s: .0022 * Math.sin(k * Math.PI) * on * (.5 + R()), spin: t * 2 + i };
})));
// wiggly blue/violet bits bursting out of the molecules (air spread)
const wigBlue = cutMesh(Pr.wave(.02, .006, '#3d9be0', 3)).userData.front.material, wigViolet = cutMesh(Pr.wave(.02, .006, '#8b4fd1', 3)).userData.front.material;
const MOL = EX.mols.map(r => [r.g.position.x, r.y, r.g.position.z]);
for (const [mi, mat] of [[0, wigBlue], [1, wigViolet]]) addP(particles(new THREE.PlaneGeometry(.02, .006), mat, 70, (i, t) => {
  const R = mulberry(i * 31 + mi * 7), m = MOL[(R() * MOL.length) | 0], t0 = HIT.bounce + .6 + R() * 2.4, life = 1.5 + R() * 1.2, k = (t - t0) / life;
  if (k < 0 || k > 1 || t > HIT.fill + .1 || mi === 1 && i > 30) return null;
  const a = R() * TAU, d = .03 + R() * .1;
  return { x: m[0] + Math.cos(a) * d * eo(k), y: m[1] + Math.sin(a) * d * eo(k), z: m[2] + (R() - .5) * .02, rz: a + Math.sin(t * 6 + i) * .4, s: Math.sin(k * Math.PI) * 1.2 };
}));
// raining blue (confetti strips) after the sky fills
addP(particles(new THREE.PlaneGeometry(.006, .0025), new THREE.MeshStandardMaterial({ color: '#4fa8ea', side: THREE.DoubleSide, roughness: .8 }), 90, (i, t) => {
  if (t < HIT.rain || t > FOLD[2] + .3) return null;
  const R = mulberry(i * 17 + 3), per = 2.4 + R() * 1.4, k = ((t - HIT.rain + R() * per) % per) / per, first = t - HIT.rain < R() * per ? 0 : 1;
  return { x: lerp(-.2, .2, R()) + Math.sin(k * 8 + i) * .01, y: .3 * (1 - k), z: lerp(.12, .28, R()), rx: k * 9 + i, ry: k * 7, rz: k * 5, s: 1 };
}));
// blue scattering away on the long sunset path
addP(particles(new THREE.PlaneGeometry(.012, .004), wigBlue, 40, (i, t) => {
  const R = mulberry(i * 41 + 9), t0 = HIT.peel + R() * 2.0, life = 1.3, k = (t - t0) / life; if (k < 0 || k > 1 || t > FOLD[3]) return null;
  const sx = lerp(-.09, .03, R()), a = Math.PI * (.15 + R() * .7);
  return { x: sx + Math.cos(a) * .08 * eo(k), y: .036 + Math.sin(a) * .1 * eo(k), z: .1 + (R() - .5) * .04, rz: a + t * 3, s: 1 - k * .4 };
}));
// paper puffs when the kids pop in / out
const PUFFS = [];
const puffs = addP(particles(quad, new THREE.MeshBasicMaterial({ map: puffTex, transparent: true, depthWrite: false, color: '#fffaf0' }), 8 * 12, billboard((i, t) => {
  const P0 = PUFFS[(i / 8) | 0]; if (!P0) return null; const j = i % 8, k = (t - P0[0]) / .55; if (k < 0 || k > 1) return null;
  const a = j / 8 * TAU, r = .012 * eo(k);
  return { x: P0[1] + Math.cos(a) * r, y: .006 + Math.abs(Math.sin(a)) * r * .6, z: P0[2] + Math.sin(a) * r * .3, s: .012 * (.6 + k) * (1 - k * k) };
})));

// ---------- the kids' choreography ----------
const blinkAt = t => { const p = t % 3.7; return p < .12 ? Math.sin(p / .12 * Math.PI) : 0; };
const hop = (S, t, t0, h = .008, d = .38) => { const k = seg(t, t0, t0 + d); if (k > 0 && k < 1) S.y += 4 * h * k * (1 - k); const q = seg(t, t0 + d, t0 + d + .15); if (q > 0 && q < 1) { const s = Math.sin(q * Math.PI) * .18; S.sy *= 1 - s; S.sx *= 1 + s * .7; } };
// spawn (pop in) and despawn per spread: [t in, t out, girl xz, boy xz]
const PLACES = [[-1, TURNS[0][0] - .3, [-.021, .165], [.021, .165]], [13.0, TURNS[1][0] + .4, [-.11, .2], [.15, .215]], [24.0, TURNS[2][0] + .4, [-.055, .22], [.06, .225]], [40.3, TURNS[3][0] + .4, [.062, .205], [.112, .22]], [50.2, CLOSE[0] - .4, [-.021, .165], [.021, .165]]];
for (const [ti, , g, b] of PLACES) if (ti > 0) { PUFFS.push([ti, g[0], g[1]]); PUFFS.push([ti + .12, b[0], b[1]]); }
function kidState(who, t) {
  const S = { vis: false, x: 0, y: 0, z: .2, face: 1, sx: 1, sy: 1, scale: 1, pose: { blink: blinkAt(t + (who === 'boy' ? 1.3 : 0)), mouth: 'smile' } }, P = S.pose, G = who === 'girl';
  const pl = PLACES.findIndex(([a, b]) => t >= a && t < b + .35); if (pl < 0) return S;
  const [a, b, gp, bp] = PLACES[pl]; const p = G ? gp : bp;
  S.vis = true; S.x = p[0]; S.z = p[1];
  S.scale = (a > 0 ? back(seg(t, a + (G ? 0 : .12), a + (G ? .3 : .42)), 1.6) : 1) * (1 - ss(seg(t, b, b + .3)));
  if (pl === 0 || pl === 4) { // reading on the rug
    P.sit = 1; P.armL = -.55; P.armR = -.55; P.look = G ? [.5, .8] : [-.5, .8];
    if (pl === 0) {
      if (G && t > 7.4 && t < 9.9) { S.face = Math.cos(seg(t, 7.4, 7.7) * Math.PI) * (t < 9.6 ? 1 : 1) ; if (t > 9.6) S.face = -Math.cos(seg(t, 9.6, 9.9) * Math.PI); P.armL = .2; P.armR = t > 8.0 ? 2.4 : .2; }
      if (!G && t > 8.0 && t < 10.0) { P.look = [-.8, -.2]; P.mouth = 'o'; }
      if (t > 10.0) { P.eyes = 'wide'; P.mouth = 'o'; P.look = [G ? .5 : -.5, .9]; S.y += Math.sin(seg(t, 10.0, 10.6) * Math.PI / 2) * .001; }
      if (t > 10.9) { const k = ss(seg(t, 10.9, 11.4)); S.x = lerp(p[0], 0, k * .7); S.z = lerp(p[1], .19, k * .7); S.scale *= 1 - k; S.y += k * .006; }
    } else { P.look = G ? [.3, -.9] : [-.3, -.9]; P.eyes = t > 51.4 ? 'happy' : 'open'; }
    return S;
  }
  if (pl === 1) { // sunlight
    P.look = G ? [-.6, -.8] : [-.8, -.6];
    if (t > HIT.sunTab && t < HIT.strips) { P.eyes = 'wide'; P.mouth = 'o'; }
    if (G && t > HIT.strips - .3) { P.armR = lerp(.2, 2.3, ss(seg(t, HIT.strips - .3, HIT.strips))); P.look = [.6, -.3]; P.mouth = 'open'; }
    if (!G && t > 19.4) { const k = seg(t, 19.4, 20.6); S.x = lerp(p[0], .12, k); if (k > 0 && k < 1) { P.walk = k * 6 * Math.PI; P.stride = 1; S.y += Math.abs(Math.sin(P.walk)) * .0012; } P.look = [-.5, -.2]; }
    if (!G && t > 20.9) { P.armL = P.armR = 2.4; P.eyes = 'happy'; P.mouth = 'open'; hop(S, t, 20.9); }
    return S;
  }
  if (pl === 2) { // air
    const mx = Math.sin(t * 1.7 + (G ? 0 : 1)) * .5; P.look = [mx, -.9];
    if (t > HIT.bounce && t < HIT.hush) { P.eyes = 'wide'; P.mouth = G ? 'o' : 'grin'; P.look = [Math.sin(t * 4 + (G ? 0 : 2)) * .9, -.8]; }
    if (t > HIT.hush && t < HIT.fill) { P.look = [0, -.9]; P.mouth = 'hmm'; if (G) P.hands = 'chin'; }
    if (t > HIT.fill) { P.eyes = 'happy'; P.mouth = 'open'; P.armL = P.armR = lerp(.2, 2.5, ss(seg(t, HIT.fill, HIT.fill + .2))); hop(S, t, HIT.fill, .012, .42); }
    if (t > HIT.fill + 1.2) { P.armL = P.armR = 1.6 + Math.sin(t * 6 + (G ? 0 : 1)) * .4; P.eyes = 'open'; P.look = [0, -.9]; }
    if (G && t > 36.6) { P.eyes = 'happy'; hop(S, t, 36.7, .006, .3); }
    return S;
  }
  if (pl === 3) { // sunset
    P.look = [-.9, -.2];
    if (t > HIT.orange) { P.eyes = 'wide'; P.mouth = 'o'; if (G && t < 47.2) P.hands = 'cheeks'; }
    if (!G && t > 46.1) { P.armL = P.armR = 2.3; P.eyes = 'happy'; P.mouth = 'open'; hop(S, t, 46.15, .01); }
    if (G && t > 47.2) { P.eyes = 'happy'; P.mouth = 'grin'; P.look = [.6, 0]; }
    return S;
  }
  return S;
}

// ---------- camera: [t, px,py,pz, tx,ty,tz (stage coords), fov, aperture, focus(0=target distance)] — a new list = a hard cut ----------
const SH = [
  [[0, 0, .0045, .232, 0, .0035, .17, 44, 2.8, .03], [2.5, 0, .006, .214, 0, .004, .16, 44, 2.8, .024]],                                     // 1 inside the gutter
  [[2.5, 0, .009, .235, 0, .009, .17, 40, 2.6], [5.0, .012, .05, .42, 0, .03, .15, 40, 2.4]],                                                // 2 pull back: paper kids reading
  [[5.0, .004, .024, .118, .0, .06, .6, 55, 2.2, .055], [7.5, .0, .026, .112, .0, .07, .6, 55, 2.2, .055]],                                  // 3 reverse shot to the real room
  [[7.5, -.03, .028, .33, -.028, .06, .1, 40, 2.4], [10.6, -.026, .03, .27, -.026, .055, .12, 40, 2.5]],                                     // 4 the question
  [[10.6, 0, .11, .205, 0, 0, .19, 40, 2.4], [11.55, 0, .022, .192, 0, 0, .19, 40, 2.4]],                                                    // 5 dive into the little book
  [[11.55, .3, .34, .82, 0, .07, .1, 46, 2.4], [13.2, .14, .25, .74, 0, .1, .08, 46, 2.4], [15.6, -.05, .12, .56, -.05, .11, .05, 40, 2.4]], // 6 page turn + title
  [[15.6, -.05, .12, .56, -.05, .11, .05, 40, 2.4], [18.0, -.03, .11, .56, -.03, .1, .05, 40, 2.4], [19.6, .08, .07, .52, .08, .07, .1, 40, 2.4], [22.5, .1, .07, .5, .1, .065, .12, 40, 2.4]],  // 7 sun → prism → rainbow
  [[22.5, -.2, .3, .8, 0, .08, .1, 46, 2.4], [23.9, -.06, .09, .46, 0, .12, .08, 44, 2.4], [32.1, .05, .085, .44, .03, .13, .08, 44, 2.4]],   // 8 page turn, then eye level among the molecules
  [[33.125, .14, .16, .8, 0, .13, .06, 46, 2.6], [38.75, .1, .14, .74, 0, .12, .06, 46, 2.6]],                                               // 9 the sky fills: wider 3/4
  [[38.75, .2, .3, .8, 0, .08, .1, 46, 2.4], [40.0, -.015, .12, .54, -.015, .055, .08, 44, 2.4], [44.9, -.005, .11, .52, -.005, .05, .09, 44, 2.4]],          // 10 page turn, high view of the long path
  [[44.9, .08, .055, .47, .085, .04, .2, 40, 2.5], [48.75, .085, .05, .42, .087, .04, .2, 40, 2.5]],                                          // 11 push in on the kids
  [[48.75, .2, .3, .8, 0, .08, .1, 46, 2.4], [50.0, .0, .06, .44, 0, .06, .12, 42, 2.4], [52.4, .0, .07, .46, 0, .06, .12, 42, 2.4], [54.2, .0, .42, .82, 0, .035, .15, 40, 3.2], [56.25, .0, .62, .95, 0, .03, .15, 38, 3.4]], // 12 home, close, crane up
];
const SHOTS = SH.map(keys => ({ t0: keys[0][0], f: track(keys.map(k => [k[0], [...k.slice(1, 10), k[10] || 0]])) }));
function camAt(t) { let s = SHOTS[0]; for (const S of SHOTS) if (t >= S.t0) s = S; const v = s.f(t); return { pos: new THREE.Vector3(v[0], v[1] + PG, v[2]), tgt: new THREE.Vector3(v[3], v[4] + PG, v[5]), fov: v[6], aper: v[7], focus: v[8] }; }

// ---------- light per spread ----------
const SUNCOL = ['#fff1dc', '#ffe1a0', '#f4f8ff', '#ffab70', '#fff1dc'];
function spreadAt(t) { let s = 0; for (let i = 0; i < TURNS.length; i++) if (t >= TURNS[i][0] + .45) s = i + 1; return s; }
function lightsAt(t) {
  const s = spreadAt(t), closing = seg(t, CLOSE[0] - .5, CLOSE[1]);
  const col = new THREE.Color(SUNCOL[s]);
  const fill = s === 2 ? seg(t, HIT.fill, HIT.fill + .4) : 0, hush = s === 2 ? seg(t, HIT.hush, HIT.hush + .3) * (1 - fill) : 0;
  return { sunI: (2.4 - hush * .7 + fill * .3) * (1 - closing * .8), sunCol: col, lampI: .25 + closing * .9 + (t > 5 && t < 7.5 ? .5 : 0), hemiI: .5 - closing * .2 + (t > 7.3 && t < 10.0 ? .9 : 0), envI: .35 };
}

// ---------- sound events (mix.py) ----------
const EV = [];
for (const r of POPS) if (r.pop) { const t0 = RISE[r.spread] + r.d; if (t0 > 0) EV.push({ t: t0 + .1, type: 'pop', s: r.spread }); }
for (const r of HANG) EV.push({ t: RISE[r.spread] + .3 + r.d + .25, type: 'tink' });
for (const [a, b] of TURNS) EV.push({ t: a + .35, type: 'page', d: b - a - .4 });
EV.push({ t: 0, type: 'glow', d: 3.5 }, { t: 10.0, type: 'glow', d: 1.5 }, { t: 10.75, type: 'whoosh' }, { t: TURNS[0][0], type: 'cut' });
for (const [ti] of PLACES) if (ti > 0) EV.push({ t: ti, type: 'poof' }, { t: ti + .12, type: 'poof' });
EV.push({ t: HIT.sunTab, type: 'tab', d: 1.2 }, { t: HIT.beam, type: 'slide', d: .6 });
for (let i = 0; i < 7; i++) EV.push({ t: HIT.strips + i * BEAT / 2, type: 'chime', n: i });
EV.push({ t: 20.9, type: 'hop' }, { t: HIT.straight, type: 'slide', d: .9 }, { t: HIT.straight + .1, type: 'slide', d: .9 });
for (let i = 0; i < 12; i++) EV.push({ t: HIT.bounce + i * BEAT / 2, type: 'tick', n: i });
EV.push({ t: HIT.fill, type: 'fill' }); for (let i = 0; i < 5; i++) EV.push({ t: HIT.fill + i * .08, type: 'clack' });
EV.push({ t: HIT.fill, type: 'hop' }, { t: 36.7, type: 'hop' }, { t: HIT.sunset, type: 'tab', d: 1.9 }, { t: 41.9, type: 'slide', d: 1.1 }, { t: HIT.peel, type: 'scatter', d: 2.2 }, { t: HIT.orange, type: 'warm' }, { t: 46.15, type: 'hop' });
EV.push({ t: CLOSE[0], type: 'creak' }, { t: CLOSE[1] - .05, type: 'thump' }, { t: HIT.card, type: 'pop', s: 9 }, { t: HIT.card, type: 'sparkle', d: 1.2 });
for (const e of HUD.blipTimes()) EV.push(e);
{ let prev = 0; for (let f = 0; f < DUR * 60; f++) { const t = f / 60, s = kidState('boy', t), ph = s.pose.walk || 0; if (s.vis && s.pose.stride && Math.floor(ph / Math.PI) !== Math.floor(prev / Math.PI)) EV.push({ t, type: 'step' }); prev = ph; } }
EV.sort((a, b) => a.t - b.t);
window.EV = EV; window.DUR = DUR;

// ---------- sky card that stays up ----------
const card = new THREE.Group(); { const m = cutMesh(Pr.skyCard(.06)); card.add(m); card.position.set(0, 2 * PG + .0004, .30); book.stage.add(card); }

// ---------- render ----------
const tmpV = new THREE.Vector3();
function toScreen(v) { const p = v.clone().project(cam); if (p.z > 1) return null; return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H]; }
let BOXES = [], SKIP3D = false; const TEXTONLY = new URLSearchParams(location.search).has('textonly');   // ?textonly=1: readcheck, no 3D drawing
window.render = function (t) {
  // book: open from the start; closes at the end
  const cl = eio(seg(t, CLOSE[0], CLOSE[1]));
  book.setOpen(Math.PI / 2 * (1 - cl));
  const spread = spreadAt(t);
  let turning = -1; for (let i = 0; i < TURNS.length; i++) if (t >= TURNS[i][0] + .45 && t < TURNS[i][1] - .1) turning = i;
  book.groundMat.map = SPREAD[spread].ground; book.groundMat.needsUpdate = true;
  book.backMat.map = SPREAD[turning >= 0 ? turning : spread].sky; book.backMat.needsUpdate = true;
  if (turning >= 0) {
    const a = TURNS[turning][0] + .45, b = TURNS[turning][1] - .1;
    book.leafFront.material.map = SPREAD[turning].ground; book.leafBack.material.map = SPREAD[turning + 1].sky;
    book.leafFront.material.emissiveMap = book.leafFront.material.map; book.leafBack.material.emissiveMap = book.leafBack.material.map;
    book.leafFront.material.needsUpdate = book.leafBack.material.needsUpdate = true;
    book.setLeaf(eio(seg(t, a, b)));
  } else book.setLeaf(0);
  updatePops(POPS, t); updateHangers(HANG, t);
  // spread 1: the sun rides up its tab, the beam slides to the prism, the colours fan out
  EX.sun1.m.position.y = -.16 * (1 - back(seg(t, HIT.sunTab, HIT.sunTab + 1.1), 1.2)) + Math.sin(t * 1.2) * .002;
  EX.sun1.m.rotation.z = Math.sin(t * 1.4) * .04;
  EX.tab1.m.position.x = -.02 * eo(seg(t, HIT.sunTab, HIT.sunTab + 1.1));
  const bm = eo(seg(t, HIT.beam, HIT.beam + .6)); EX.beam.m.scale.x = Math.max(bm, .001); EX.beam.g.visible = EX.beam.g.visible && bm > 0;
  EX.spec.forEach((r, i) => { const k = eo(seg(t, HIT.strips + i * BEAT / 2, HIT.strips + i * BEAT / 2 + .45)); r.m.scale.x = Math.max(k, .001); r.g.visible = r.g.visible && k > 0; });
  // spread 2: straight strips, zigzags, slats
  EX.straight.forEach((r, i) => { const k = ss(seg(t, HIT.straight + i * .1, HIT.straight + i * .1 + .9)); r.m.scale.x = Math.max(k, .001); r.g.visible = r.g.visible && k > 0 && t < HIT.fill; });
  for (const r of EX.zig) { const t0 = HIT.bounce + r.seg * BEAT / 2 + r.col * BEAT / 4, k = eo(seg(t, t0, t0 + .28)); r.m.scale.x = Math.max(k, .001); r.g.visible = r.g.visible && k > 0 && t < HIT.fill; }
  const s2 = t > RISE[2] && t < FOLD[2] + .4;
  SLATS.forEach((g, i) => { g.visible = s2; g.rotation.y = Math.PI * eio(seg(t, HIT.fill + i * .08, HIT.fill + .45 + i * .08)); });
  // spread 3: the sun goes down its tab; the long path lights up; orange and red arrive
  EX.sun3.m.position.y = -.10 * eio(seg(t, HIT.sunset, HIT.sunset + 1.9)) + Math.sin(t * 1.1) * .0015;
  EX.tab3.m.position.x = -.02 * eio(seg(t, HIT.sunset, HIT.sunset + 1.9));
  EX.path.forEach((r, i) => { const t0 = 41.9 + i * .22, k = eo(seg(t, t0, t0 + .3)); r.m.scale.x = Math.max(k, .001); r.g.visible = r.g.visible && k > 0; if (i >= 3) r.m.scale.y = 1 + Math.sin(seg(t, HIT.orange, HIT.orange + .6) * Math.PI) * .6; });
  EX.mols3.forEach((r, i) => { r.m.position.y = Math.sin(t * 1.5 + i) * .002; });
  // the little book glows
  const gOn = glowOn(t); MB.mat.emissiveIntensity = gOn * 1.6; glowL.intensity = gOn * .02;
  MB.g.visible = t < TURNS[0][0] + .3 || (t > PLACES[4][0] && t < CLOSE[0] - .2);
  // the sky card
  const ck = back(seg(t, HIT.card, HIT.card + .5), 1.8); card.visible = t > HIT.card; card.rotation.x = -(Math.PI / 2) * (1 - ck);
  // kids
  const KS = {};
  for (const k of [girl, boy]) {
    const s = kidState(k.who, t); KS[k.who] = s;
    k.root.visible = k.shadow.visible = s.vis && s.scale > .01;
    if (!k.root.visible) continue;
    k.pose(s.pose);
    k.root.position.set(s.x, s.y, s.z);
    k.setBack(s.face < 0); k.body.scale.set(s.sx * Math.max(Math.abs(s.face), .05) * s.scale, s.sy * s.scale, s.scale);
    k.shadow.position.set(s.x, .0004, s.z); k.shadow.scale.setScalar(s.scale * clamp(1 - s.y * 30, .4, 1));
  }
  // lights
  const Lt = lightsAt(t);
  sun.intensity = Lt.sunI; sun.color.copy(Lt.sunCol); sun.position.set(spread === 3 ? -.5 : -.3, spread === 3 ? .3 : .6, .75);
  spot.intensity = Lt.lampI * 2.2; hemi.intensity = Lt.hemiI; scene.environmentIntensity = Lt.envI; scene.backgroundIntensity = .75;
  // camera
  const C = camAt(t);
  cam.position.copy(C.pos); cam.fov = C.fov; cam.lookAt(C.tgt); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); camQ.copy(cam.quaternion);
  post.dof.focus = C.focus > .001 ? C.focus : C.pos.distanceTo(C.tgt); post.dof.aper = C.aper; post.dof.maxCoc = 12;
  post.vig.uniforms.warm.value = .1; post.bloom.strength = .2 + gOn * .25;
  for (const p of PS) p.userData.update(t);
  scene.updateMatrixWorld(true);
  if (!SKIP3D && !TEXTONLY) post.composer.render();
  // overlay
  OX.clearRect(0, 0, W, H); BOXES = [];
  const an = {}; for (const k of [girl, boy]) if (KS[k.who].vis) an[k.who] = toScreen(k.head(tmpV, KS[k.who].pose.sit));
  HUD.drawTitle(OX, t, BOXES);
  HUD.drawBubbles(OX, t, an, BOXES);
  if (!NOSUBS) HUD.drawSubs(OX, t, DURS, BOXES);
  const fade = 1 - seg(t, 0, .8) * (1 - seg(t, DUR - 1.0, DUR));
  if (fade > 0) { OX.fillStyle = `rgba(0,0,0,${fade})`; OX.fillRect(0, 0, W, H); }
};
window.TEXTS = t => { SKIP3D = true; window.render(t); SKIP3D = false; return BOXES.map(b => ({ ...b })); };
window.DBG = { girl, boy, book, cam, EX };
window.render(0);
window.READY = true;
