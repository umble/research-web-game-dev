/*
 * Cartoon-stage rig for a 1080x1920 HyperFrames scene.
 * Ported from bang-motion/assets/starter-explainer-panggung.html (MIT, Bang Tutorial).
 * Differences from the starter, required by the HyperFrames render contract:
 *   - no clock, autoplay, loop or scrub panel: HyperFrames seeks the paused timeline;
 *   - no repeat:-1: every looping tween gets a finite repeat that covers the scene;
 *   - no Math.random / Date.now: all variation is index-based;
 *   - portrait camera centred on (540, 960).
 * Joint rule kept from bang-motion: GSAP tweens the J() proxy, the proxy writes the
 * SVG transform attribute; placement groups and animated groups are different elements.
 */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const C = {
    cream: '#FFF3DC', white: '#FFFDF5', navy: '#345867', deep: '#172E3C', teal: '#237C80',
    mint: '#8DD3C3', blue: '#5AABB8', gold: '#F4BC52', coral: '#E0714F', rust: '#C86545',
    ink: '#263746', sand: '#E6D5AC', sand2: '#D6BF8E', skin: '#CB895F', wall: '#F3EAD6',
    wall2: '#E4D8BE', metal: '#A9B5B3', steam: '#F7F4EA', skyA: '#BFDDE3', skyB: '#F6EFDD',
    leaf: '#6FAE8C', leaf2: '#4E9474', wood: '#B97C4E', wood2: '#9A6440', glass: '#CDE8EC',
  };
  const DISPLAY = "'Archivo Black', sans-serif";
  const LABEL = "'Nunito', sans-serif";

  function make(prefix, svg, tl, dur) {
    const N = (tag, a = {}, p = svg) => {
      const n = document.createElementNS(NS, tag);
      for (const k in a) n.setAttribute(k, a[k]);
      p.appendChild(n);
      return n;
    };
    const G = (a = {}, p = svg) => N('g', a, p);
    const R = (x, y, w, h, f, rx = 0, p = svg, a = {}) => N('rect', { x, y, width: w, height: h, rx, fill: f, ...a }, p);
    const CI = (cx, cy, r, f, p = svg, a = {}) => N('circle', { cx, cy, r, fill: f, ...a }, p);
    const EL = (cx, cy, rx, ry, f, p = svg, a = {}) => N('ellipse', { cx, cy, rx, ry, fill: f, ...a }, p);
    const PA = (d, f, p = svg, a = {}) => N('path', { d, fill: f || 'none', ...a }, p);
    const LN = (d, st, w, p = svg, a = {}) =>
      N('path', { d, fill: 'none', stroke: st, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...a }, p);
    const TX = (x, y, t, size, f, p = svg, a = {}) => {
      const n = N('text', { x, y, 'font-size': size, fill: f, 'text-anchor': 'middle', 'font-family': DISPLAY, ...a }, p);
      n.textContent = t;
      return n;
    };
    const shadow = (x, y, rx, p = svg) => EL(x, y, rx, 16, C.deep, p, { opacity: 0.13 });
    const sh = (hex, f) => {
      const n = parseInt(hex.slice(1), 16);
      const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
      return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    };
    /* Joint: transform written by hand, so the pivot is the local origin, not the bbox. */
    function J(el, tx = 0, ty = 0) {
      const j = {
        el, tx, ty, x: 0, y: 0, r: 0, sx: 1, sy: 1,
        apply() { el.setAttribute('transform', `translate(${j.tx + j.x},${j.ty + j.y}) rotate(${j.r}) scale(${j.sx},${j.sy})`); },
      };
      j.apply();
      return j;
    }
    const defs = N('defs');
    const lin = (id, a, b, vertical = true) => {
      const g = N('linearGradient', { id: prefix + id, x1: 0, y1: 0, x2: vertical ? 0 : 1, y2: vertical ? 1 : 0 }, defs);
      N('stop', { offset: 0, 'stop-color': a }, g);
      N('stop', { offset: 1, 'stop-color': b }, g);
      return `url(#${prefix}${id})`;
    };
    const skyFill = lin('sky', C.skyA, C.skyB);

    /* ---------- timing helpers: finite repeats only ---------- */
    const reps = (at, period) => Math.max(0, Math.ceil((dur - at) / period) + 1);
    const rot = (j, at, v, d, ease = 'power2.inOut') => tl.to(j, { r: v, duration: d, ease, onUpdate: j.apply }, at);
    const prop = (j, at, vals, d, ease = 'power2.inOut') => tl.to(j, { ...vals, duration: d, ease, onUpdate: j.apply }, at);
    const sway = (j, at, v, d) =>
      tl.to(j, { r: v, duration: d, ease: 'sine.inOut', yoyo: true, repeat: reps(at, d), onUpdate: j.apply }, at);
    const spin = (j, at, period, dir = 1) =>
      tl.fromTo(j, { r: 0 }, { r: 360 * dir, duration: period, ease: 'none', repeat: reps(at, period), onUpdate: j.apply, immediateRender: false }, at);
    const show = (t, at, d = 0.3) => tl.fromTo(t, { opacity: 0 }, { opacity: 1, duration: d, ease: 'power2.out', immediateRender: false }, at);
    const hide = (t, at, d = 0.3) => tl.to(t, { opacity: 0, duration: d, ease: 'power2.in' }, at);
    /* particle: one motion tween + one keyframed opacity tween */
    const drift = (el, at, { x = 0, y = -200, scale = null, d = 3, peak = 0.8 } = {}) => {
      const to = { x, y, duration: d, ease: 'sine.out', repeat: reps(at, d), immediateRender: false };
      if (scale != null) to.scale = scale;
      tl.fromTo(el, { x: 0, y: 0, scale: scale != null ? 0.5 : 1, transformOrigin: '50% 50%' }, to, at);
      tl.fromTo(el, { opacity: 0 }, { keyframes: { opacity: [0, peak, peak, 0], easeEach: 'none' }, duration: d, repeat: reps(at, d), ease: 'none', immediateRender: false }, at);
    };
    /* deterministic flicker: opacity keyframes, offset per index */
    /* particle at a placed position: placement group + animated child (Law 5) */
    const particle = (p, x, y, build) => { const g = G({ transform: `translate(${x},${y})` }, p); return build(g); };
    const twinkle = (el, at, i, d = 1.2) =>
      tl.fromTo(el, { opacity: 0.15 }, { keyframes: { opacity: [0.15, 1, 0.3, 0.9, 0.15], easeEach: 'none' }, duration: d + (i % 3) * 0.17, repeat: reps(at, d), ease: 'none', immediateRender: false }, at + (i % 5) * 0.13);

    /* ---------- camera: hold -> one move per beat -> hold; zoom 1.08-1.95 ---------- */
    function camera(g, wrap, x, y, z) {
      const c = { x, y, z, ox: 0, oy: 0, blur: 0 };
      c.apply = () => {
        g.setAttribute('transform', `translate(${540 - (c.x + c.ox) * c.z},${960 - (c.y + c.oy) * c.z}) scale(${c.z})`);
        wrap.style.filter = c.blur > 0.05 ? `blur(${c.blur}px)` : 'none';
      };
      c.apply();
      return c;
    }
    const cam = (c, at, x, y, z, d = 1.4, ease = 'power2.inOut') => tl.to(c, { x, y, z, duration: d, ease, onUpdate: c.apply }, at);
    /* 72 px vertical slide between stages: out 0.28 s, in 0.42 s, blur <= 10 px */
    const slideOut = (c, at) => tl.to(c, { oy: -72, blur: 10, duration: 0.28, ease: 'power2.in', onUpdate: c.apply }, at);
    const slideIn = (c, at = 0) => tl.fromTo(c, { oy: 72, blur: 10 }, { oy: 0, blur: 0, duration: 0.42, ease: 'power3.out', onUpdate: c.apply, immediateRender: true }, at);

    /* ---------- motion signature: coral "aha" spark ---------- */
    function spark(p, x, y, at, size = 1) {
      const g = G({ transform: `translate(${x},${y}) scale(${size})`, opacity: 0 }, p);
      const rays = [];
      for (let i = 0; i < 8; i++) {
        const rg = G({ transform: `rotate(${i * 45})` }, g);
        rays.push(N('line', { x1: 0, y1: -40, x2: 0, y2: -40, stroke: i % 2 ? C.gold : C.coral, 'stroke-width': 14, 'stroke-linecap': 'round' }, rg));
      }
      const dot = CI(0, 0, 0, C.coral, g);
      tl.set(g, { opacity: 1 }, at);
      tl.fromTo(dot, { attr: { r: 0 } }, { attr: { r: 26 }, duration: 0.16, ease: 'back.out(3)', immediateRender: false }, at);
      tl.to(dot, { attr: { r: 0 }, duration: 0.25, ease: 'power2.in' }, at + 0.3);
      rays.forEach((l, i) => {
        const len = i % 2 ? 70 : 100;
        tl.fromTo(l, { attr: { y1: -40, y2: -40 } }, { attr: { y1: -48, y2: -48 - len }, duration: 0.22, ease: 'power3.out', immediateRender: false }, at + 0.03);
        tl.to(l, { attr: { y1: -48 - len, y2: -52 - len }, duration: 0.3, ease: 'power2.in' }, at + 0.3);
      });
      tl.set(g, { opacity: 0 }, at + 0.62);
      return g;
    }

    /* ---------- sticky note: the only text, diegetic ---------- */
    function note(p, x, y, angle, num, lines, at, { fill = C.gold, w = 400, size = 42, numFill = '#9C3F27' } = {}) {
      const place = G({ transform: `translate(${x},${y}) rotate(${angle})` }, p);
      const inner = G({}, place), j = J(inner);
      const lh = size * 1.3, top = num ? 128 : 76;
      const h = top + (lines.length - 1) * lh + 44;
      R(-w / 2 + 8, 10, w, h, C.deep, 6, inner, { opacity: 0.12 });
      R(-w / 2, 0, w, h, fill, 6, inner);
      R(-50, -16, 100, 34, C.white, 3, inner, { opacity: 0.7 });
      if (num) TX(-w / 2 + 32, 72, num, 38, numFill, inner, { 'text-anchor': 'start' });
      lines.forEach((t, i) => TX(-w / 2 + 32, top + i * lh, t, size, C.ink, inner, { 'text-anchor': 'start' }));
      if (at > 0) {
        j.sx = j.sy = 0;
        j.apply();
        tl.to(j, { sx: 1, sy: 1, duration: 0.45, ease: 'back.out(2.2)', onUpdate: j.apply }, at);
      }
      sway(j, Math.max(0, at) + 0.5, 1.6, 1.8);
      return j;
    }
    /* notes leave before a push-in (never half-cut) and come back for the payoff */
    const noteOut = (j, at) => tl.to(j, { sx: 0, sy: 0, duration: 0.25, ease: 'back.in(2)', onUpdate: j.apply }, at);
    const noteIn = (j, at) => tl.to(j, { sx: 1, sy: 1, duration: 0.4, ease: 'back.out(2.2)', onUpdate: j.apply }, at);

    /* ---------- character rig (feet at y=0, ~555 px tall at scale 1) ---------- */
    function character(p, x, ground, scale, { shirt = C.teal, pants = C.navy, shoes = '#2C2A2E', hair = C.ink, skin = C.skin, seed = 0 } = {}) {
      const sd = shadow(x, ground + 4, 72 * scale, p);
      const place = G({ transform: `translate(${x},${ground}) scale(${scale})` }, p);
      const rootEl = G({}, place), root = J(rootEl);
      const ref = { root, place, scale, sd, seed };
      for (const side of ['R', 'L']) {
        const sx = side === 'L' ? -26 : 26, dk = side === 'R' ? 0.86 : 1;
        const tEl = G({}, rootEl), thigh = J(tEl, sx, -214); R(-24, -10, 48, 118, sh(pants, dk), 21, tEl);
        const sEl = G({}, tEl), shin = J(sEl, 0, 102); R(-21, -8, 42, 108, sh(pants, dk), 18, sEl);
        const fEl = G({}, sEl), foot = J(fEl, 0, 96); PA('M -24 -10 L 16 -10 C 24 4 46 4 50 16 L 50 26 L -26 26 Z', sh(shoes, dk), fEl);
        ref[side + 'thigh'] = thigh; ref[side + 'shin'] = shin; ref[side + 'foot'] = foot;
      }
      const tEl = G({}, rootEl), torso = J(tEl, 0, -214); ref.torso = torso;
      const arm = (side, front) => {
        const s = side === 'L' ? -1 : 1, aEl = G({}, tEl), a = J(aEl, 50 * s, -126);
        R(-17, -16, 34, 98, front ? shirt : sh(shirt, 0.86), 16, aEl);
        const fEl = G({}, aEl), f = J(fEl, 0, 78); R(-15, -12, 30, 90, front ? skin : sh(skin, 0.9), 14, fEl);
        const hEl = G({}, fEl), h = J(hEl, 0, 74); EL(0, 4, 17, 21, front ? skin : sh(skin, 0.9), hEl);
        ref[side + 'arm'] = a; ref[side + 'fore'] = f; ref[side + 'hand'] = h; ref[side + 'handEl'] = hEl;
      };
      arm('R', false);
      PA('M -48 -152 C -64 -144 -70 -112 -66 -76 L -58 8 C -28 22 32 22 60 8 L 67 -76 C 71 -112 60 -144 45 -152 Z', shirt, tEl);
      PA('M 46 -146 C 64 -130 68 -100 64 -62 L 57 8 L 36 12 L 40 -140 Z', sh(shirt, 0.88), tEl);
      R(-15, -178, 30, 40, skin, 12, tEl);
      R(-58, -2, 117, 22, sh(shirt, 0.82), 9, tEl);
      arm('L', true);
      const hEl = G({}, tEl), head = J(hEl, 0, -160); ref.head = head;
      EL(-72, -70, 13, 20, skin, hEl); EL(72, -70, 13, 20, skin, hEl);
      PA('M -74 -120 C -74 -180 74 -180 74 -120 L 74 -60 C 74 -6 -74 -6 -74 -60 Z', skin, hEl);
      PA('M -76 -110 C -80 -175 80 -175 76 -110 L 62 -104 C 20 -130 -10 -120 -50 -108 Z', hair, hEl);
      const eyes = G({}, hEl), ej = J(eyes, 0, -86); ref.eyes = ej;
      CI(-28, 0, 7, C.ink, eyes); CI(28, 0, 7, C.ink, eyes);
      ref.brows = LN('M -40 -104 C -33 -110 -22 -110 -16 -106 M 16 -106 C 22 -110 33 -110 40 -104', C.ink, 4, hEl);
      ref.mouth = LN('M -16 -46 C -6 -36 6 -36 16 -46', C.ink, 5, hEl);
      return ref;
    }
    const MOUTH = {
      happy: 'M -20 -48 C -8 -30 8 -30 20 -48',
      worried: 'M -16 -36 C -6 -46 6 -46 16 -36',
      wow: 'M -8 -46 C -8 -30 8 -30 8 -46 C 8 -50 -8 -50 -8 -46',
    };
    const BROWS = {
      happy: 'M -40 -106 C -33 -114 -22 -114 -16 -108 M 16 -108 C 22 -114 33 -114 40 -106',
      worried: 'M -40 -100 C -33 -104 -22 -110 -16 -114 M 16 -114 C 22 -110 33 -104 40 -100',
      wow: 'M -40 -112 C -33 -120 -22 -120 -16 -116 M 16 -116 C 22 -120 33 -120 40 -112',
    };
    const face = (ch, e, at) => {
      tl.to(ch.mouth, { attr: { d: MOUTH[e] }, duration: 0.12 }, at);
      tl.to(ch.brows, { attr: { d: BROWS[e] }, duration: 0.12 }, at);
    };
    const setFace = (ch, e) => { ch.mouth.setAttribute('d', MOUTH[e]); ch.brows.setAttribute('d', BROWS[e]); };
    /* idle: breathing sways + blink every ~3.5 s */
    function idle(ch, from) {
      sway(ch.torso, from, 1.1, 1.7);
      sway(ch.head, from + 0.3, -1.7, 2.3);
      const period = 3.3 + ch.seed * 0.37;
      tl.to(ch.eyes, {
        keyframes: [{ sy: 1, duration: period }, { sy: 0.06, duration: 0.01 }, { sy: 0.06, duration: 0.13 }, { sy: 1, duration: 0.01 }],
        repeat: reps(from, period + 0.15), ease: 'none', onUpdate: ch.eyes.apply,
      }, from);
    }
    function walk(ch, at, d, dx) {
      const n = Math.max(1, Math.round(d / 0.39));
      tl.to(ch.root, { x: '+=' + dx, duration: d, ease: 'none', onUpdate: ch.root.apply }, at);
      tl.to(ch.sd, { x: '+=' + dx * ch.scale, duration: d, ease: 'none' }, at);
      const leg = (j, a, b) => tl.fromTo(j, { r: a }, { r: b, duration: 0.39, ease: 'sine.inOut', yoyo: true, repeat: n - 1, onUpdate: j.apply, immediateRender: false }, at);
      leg(ch.Lthigh, -15, 15); leg(ch.Rthigh, 15, -15); leg(ch.Lshin, 0, 18); leg(ch.Rshin, 18, 0);
      [ch.Lthigh, ch.Rthigh, ch.Lshin, ch.Rshin].forEach((j) => rot(j, at + d, 0, 0.3));
    }

    /* ---------- shared kitchen backdrop: >= 7 living things ---------- */
    function kitchen(p, { counterY = 1320, windowX = 640, clockX = 300, plantX = 120, lampX = null, tiles = true, wallTint = C.wall } = {}) {
      R(-500, -400, 2080, counterY + 900, wallTint, 0, p);
      if (tiles) for (let x = -500; x < 1580; x += 90) for (let y = counterY - 270; y < counterY; y += 90) R(x + 4, y + 4, 82, 82, C.white, 8, p, { opacity: 0.55 });
      // window with drifting clouds
      const win = G({ transform: `translate(${windowX},300)` }, p);
      const clipId = prefix + 'win';
      const cp = N('clipPath', { id: clipId }, defs); R(0, 0, 340, 400, '#000', 14, cp);
      R(-22, -22, 384, 444, C.white, 22, win);
      const inside = G({ 'clip-path': `url(#${clipId})` }, win);
      R(0, 0, 340, 400, skyFill, 0, inside);
      const sun = CI(250, 110, 46, C.gold, inside, { opacity: 0.85 });
      tl.fromTo(sun, { attr: { cy: 110 } }, { attr: { cy: 96 }, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: reps(0, 2.6), immediateRender: false }, 0);
      [[-40, 120, 1], [180, 250, 0.8], [60, 330, 0.65]].forEach(([cx, cy, s], i) => {
        const cg = G({ transform: `translate(${cx},${cy}) scale(${s})` }, inside), cl = G({}, cg), cj = J(cl);
        EL(0, 0, 70, 30, C.white, cl); EL(-34, -8, 34, 28, C.white, cl); EL(30, -18, 40, 34, C.white, cl);
        tl.fromTo(cj, { x: -60 }, { x: 140, duration: 7 + i * 2, ease: 'none', onUpdate: cj.apply, immediateRender: true }, 0);
      });
      R(166, 0, 8, 400, C.white, 0, win); R(0, 196, 340, 8, C.white, 0, win);
      // wall clock with moving hands
      if (clockX != null) {
      const ck = G({ transform: `translate(${clockX},330)` }, p);
      CI(0, 0, 74, C.navy, ck); CI(0, 0, 60, C.cream, ck);
      for (let i = 0; i < 12; i++) R(-3, -54, 6, 12, C.navy, 2, G({ transform: `rotate(${i * 30})` }, ck));
      const hh = G({}, ck), hj = J(hh); R(-4, -32, 8, 36, C.ink, 4, hh);
      const mh = G({}, ck), mj = J(mh); R(-3, -48, 6, 52, C.coral, 3, mh);
      hj.r = 120; hj.apply();
      spin(mj, 0, 6); tl.fromTo(hj, { r: 120 }, { r: 150, duration: dur, ease: 'none', onUpdate: hj.apply, immediateRender: false }, 0);
      CI(0, 0, 7, C.ink, ck);
      }
      // hanging plant swaying
      const pl = G({ transform: `translate(${plantX},0)` }, p), plj = G({}, pl), pj = J(plj);
      LN('M 0 -400 L 0 200', C.ink, 4, plj);
      PA('M -60 200 L 60 200 L 44 290 L -44 290 Z', C.coral, plj);
      [[-50, 240, -30], [50, 240, 30], [-20, 210, -10], [30, 200, 15]].forEach(([lx, ly, a], i) => {
        const lg = G({ transform: `translate(${lx},${ly})` }, plj), le = G({}, lg), lj = J(le);
        EL(0, 60, 18, 64, i % 2 ? C.leaf : C.leaf2, le); lj.r = a; lj.apply();
        sway(lj, 0.2 * i, a + 8, 1.3 + i * 0.2);
      });
      sway(pj, 0, 3, 2.1);
      // pendant lamp
      const lamp = G({ transform: `translate(${lampX == null ? windowX - 120 : lampX},-400)` }, p), lmp = G({}, lamp), lmj = J(lmp);
      LN('M 0 0 L 0 520', C.ink, 4, lmp); PA('M -70 600 C -70 530 70 530 70 600 Z', C.teal, lmp);
      const bulb = CI(0, 604, 20, C.gold, lmp);
      twinkle(bulb, 0, 2, 2.4);
      sway(lmj, 0.4, 2.2, 2.6);
      return { counterY };
    }
    /* counter: drawn after the characters that stand behind it */
    function counter(p, y = 1320) {
      R(-500, y, 2080, 44, C.navy, 0, p);
      R(-500, y + 44, 2080, 900, C.teal, 0, p);
      for (let x = -460; x < 1580; x += 300) {
        R(x, y + 90, 260, 560, sh(C.teal, 0.92), 12, p);
        R(x + 110, y + 130, 40, 10, C.gold, 5, p);
      }
    }

    /* ---------- props (placement group outside, animated joints inside) ---------- */
    function jarProp(p, x, y, s = 1) {
      const g = G({ transform: `translate(${x},${y}) scale(${s})` }, p);
      shadow(0, 2, 110, g);
      R(-95, -200, 190, 200, C.glass, 26, g, { opacity: 0.9 });
      const pickles = [];
      [[-40, -70], [20, -100], [45, -45]].forEach(([px, py], i) => {
        const pg = G({ transform: `translate(${px},${py})` }, g), pe = G({}, pg), pj = J(pe);
        EL(0, 0, 22, 48, i % 2 ? C.leaf : C.leaf2, pe);
        pj.r = -20 + i * 18; pj.apply();
        sway(pj, i * 0.2, pj.r + 8, 0.9 + i * 0.2);
        pickles.push(pj);
      });
      R(-70, -170, 20, 120, C.white, 10, g, { opacity: 0.5 });
      const lidEl = G({}, g), lid = J(lidEl, 0, -200);
      R(-104, -38, 208, 42, C.gold, 10, lidEl);
      for (let i = 0; i < 9; i++) R(-94 + i * 22, -34, 8, 34, sh(C.gold, 0.85), 3, lidEl);
      // rubber band lives on the lid so it travels with it
      const bandEl = G({}, lidEl), band = J(bandEl, 0, -17);
      EL(0, 0, 108, 13, 'none', bandEl, { stroke: C.coral, 'stroke-width': 11 });
      return { g, lid, lidEl, band, bandEl, pickles };
    }
    function potProp(p, x, y, s = 1) {
      const g = G({ transform: `translate(${x},${y}) scale(${s})` }, p);
      R(-170, -20, 340, 20, C.deep, 6, g);
      const flames = [];
      for (let i = 0; i < 6; i++) {
        const f = PA(`M ${-120 + i * 48} -20 C ${-134 + i * 48} -40 ${-120 + i * 48} -62 ${-112 + i * 48} -74 C ${-104 + i * 48} -62 ${-92 + i * 48} -40 ${-104 + i * 48} -20 Z`, i % 2 ? C.blue : C.mint, g);
        tl.fromTo(f, { scaleY: 0.6, transformOrigin: '50% 100%' }, { scaleY: 1.15, duration: 0.16 + (i % 3) * 0.05, yoyo: true, repeat: reps(0, 0.16), ease: 'sine.inOut', immediateRender: false }, (i % 4) * 0.04);
        flames.push(f);
      }
      R(-200, -60, 30, 18, C.deep, 8, g); R(170, -60, 30, 18, C.deep, 8, g);
      R(-170, -250, 340, 230, C.coral, 26, g);
      R(-170, -250, 340, 26, sh(C.coral, 0.86), 10, g);
      R(-140, -200, 24, 130, C.white, 12, g, { opacity: 0.25 });
      const foam = [];
      for (let i = 0; i < 8; i++) foam.push(CI(-150 + i * 43, -252, 6, C.white, g));
      const drips = [R(-176, -250, 24, 0, C.white, 12, g), R(152, -250, 24, 0, C.white, 12, g)];
      const spoonPlace = G({ transform: 'translate(0,-262)' }, g), spoonEl = G({}, spoonPlace), spoon = J(spoonEl);
      R(-250, -11, 420, 22, C.wood, 11, spoonEl);
      EL(200, 0, 56, 30, C.wood2, spoonEl);
      return { g, foam, drips, spoon, spoonEl, flames };
    }
    function canProp(p, x, y, s = 1) {
      const g = G({ transform: `translate(${x},${y}) scale(${s})` }, p), inner = G({}, g), can = J(inner);
      shadow(0, 2, 70, inner);
      R(-58, -190, 116, 190, C.coral, 16, inner);
      EL(0, -190, 58, 14, C.metal, inner);
      R(-58, -130, 116, 50, C.cream, 0, inner, { opacity: 0.9 });
      const towelEl = G({}, inner), towel = J(towelEl, -64, 0);
      R(0, -170, 128, 150, C.white, 10, towelEl);
      LN('M 20 -150 L 20 -40 M 64 -150 L 64 -40 M 108 -150 L 108 -40', C.glass, 4, towelEl);
      const frost = [];
      for (let i = 0; i < 7; i++) {
        const fx = -40 + ((i * 37) % 90), fy = -170 + ((i * 53) % 150);
        frost.push(PA(`M ${fx} ${fy - 12} L ${fx + 4} ${fy - 4} L ${fx + 12} ${fy} L ${fx + 4} ${fy + 4} L ${fx} ${fy + 12} L ${fx - 4} ${fy + 4} L ${fx - 12} ${fy} L ${fx - 4} ${fy - 4} Z`, C.white, inner, { opacity: 0 }));
      }
      return { g, inner, can, towel, towelEl, frost };
    }
    function clipProp(p, x, y, s = 1) {
      const g = G({ transform: `translate(${x},${y}) scale(${s})` }, p), inner = G({}, g), clip = J(inner);
      LN('M -26 -40 L -18 -96 L 18 -96 L 26 -40', C.metal, 7, inner);
      PA('M -40 -44 L 40 -44 L 32 24 L -32 24 Z', C.ink, inner);
      R(-34, -48, 68, 10, '#45566A', 4, inner);
      return { g, inner, clip };
    }
    function breadProp(p, x, y, s = 1) {
      const g = G({ transform: `translate(${x},${y}) scale(${s})` }, p), inner = G({}, g), bread = J(inner);
      PA('M -110 0 L -110 -150 C -150 -160 -150 -250 -80 -250 C -40 -290 40 -290 80 -250 C 150 -250 150 -160 110 -150 L 110 0 Z', C.gold, inner);
      PA('M -90 -14 L -90 -150 C -122 -164 -118 -230 -72 -232 C -36 -266 36 -266 72 -232 C 118 -230 122 -164 90 -150 L 90 -14 Z', C.cream, inner);
      for (let i = 0; i < 6; i++) CI(-50 + ((i * 41) % 100), -60 - ((i * 59) % 140), 4, C.sand2, inner);
      return { g, inner, bread };
    }

    return { C, N, G, R, CI, EL, PA, LN, TX, J, sh, jarProp, potProp, canProp, clipProp, breadProp, shadow, lin, skyFill, defs, reps, rot, prop, sway, spin, show, hide, drift, twinkle, particle,
      camera, cam, slideIn, slideOut, spark, note, noteOut, noteIn, character, face, setFace, idle, walk, kitchen, counter, LABEL, DISPLAY };
  }

  window.Rig = { make, C };
})();
