"""Mix: score (music/score.wav) + Kokoro narration + paper foley from events.json + bubble blips + room tone -> mix.wav
Run: $LIB/.venv/bin/python mix.py   (after core/render/events.mjs, core/tts/tts.py and music/score.py)
The music ducks ~8 dB under the voice. 32.1–33.125 is the held breath: everything but room tone is gated."""
import sys, os, re, json, numpy as np, soundfile as sf
from math import gcd
from scipy.signal import resample_poly
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, norm, brown, clack, whoosh, creak, thump, ding, pop, add, compress, limit
D = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(D, 'events.json')))
DUR = E['dur']; N = int(round(DUR * SR)); EV = E['ev']
HUSH = (32.1, 33.125)
rng = np.random.default_rng(11)
def rs(y, a, b): g = gcd(int(a), int(b)); return y if a == b else resample_poly(y, int(b) // g, int(a) // g, axis=0)
def nz(d): return rng.standard_normal(len(t_(d)))
def sine(f, d): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, len(t_(d))).astype(float)) / SR)
def tri(f, d): ph = np.cumsum(np.broadcast_to(f, len(t_(d))).astype(float)) / SR % 1; return 4 * np.abs(ph - .5) - 1
def sq(f, d): return np.sign(sine(f, d)) * .6

# ---------------- paper foley ----------------
def paper_pop(): d = .16; return norm(bp(nz(d), 1200, 6000) * env_exp(d, .018) + .6 * sine(np.linspace(380, 160, len(t_(d))), d) * env_exp(d, .03))
def string_tink(): d = .5; return norm(sine(2600 + rng.uniform(-200, 200), d) * env_exp(d, .12) + .3 * sine(5300, d) * env_exp(d, .05))
def page_turn(d): tt = t_(d); return norm(bp(nz(d), 900, 7000) * (np.sin(np.pi * tt / d) ** 1.2) * (.7 + .3 * np.sin(2 * np.pi * 7 * tt)))
def glow(d): tt = t_(d); return norm(sum(sine(f, d) * (.5 + .5 * np.sin(2 * np.pi * (2 + i) * tt)) for i, f in enumerate((1760, 2217, 2637, 3520)))) * np.sin(np.pi * tt / d)
def poof(): d = .35; return norm(lp(nz(d), 1800) * env_ad(d, .02, .1))
def tab_slide(d): tt = t_(d); return norm(bp(nz(d), 600, 3500) * (.5 + .5 * (rng.random(len(tt)) > .7))) * np.sin(np.pi * tt / d) ** .6
def strip_slide(d): tt = t_(d); return norm(bp(nz(d), 2000, 8000)) * np.sin(np.pi * tt / d) ** 1.5
def tick(): d = .06; return norm(bp(nz(d), 2500, 8000) * env_exp(d, .008))
def flap(): d = .09; return norm(bp(nz(d), 500, 3000) * env_exp(d, .015) + .4 * sine(160, d) * env_exp(d, .02))
def scatter(d): tt = t_(d); x = bp(nz(d), 3000, 9000) * (rng.random(len(tt)) > .985) * 4; return norm(lp(x, 9000)) * np.sin(np.pi * tt / d)
def hop(): d = .14; return norm(sine(np.linspace(300, 700, len(t_(d))), d) * env_exp(d, .05))
def step(): d = .05; return norm(bp(nz(d), 800, 4000) * env_exp(d, .01))
def sparkle(d): tt = t_(d); return norm(sum(sine(f, d) * env_exp(d, .15) * (rng.random(len(tt)) > .8) for f in (3136, 3951, 4699))) * np.sin(np.pi * tt / d) ** .3
def cut_paper(): d = .12; return norm(hp(nz(d), 1500) * env_exp(d, .02))
def env_ad(d, a=.004, tau=.1):
    x = env_exp(d, tau); n = int(a * SR)
    if n: x[:n] *= np.linspace(0, 1, n)
    return x
def blip(who):
    d = .055; f = (880 if who == 'girl' else 440) * (2 ** (rng.integers(0, 5) / 12))
    return (tri(f, d) if who == 'girl' else sq(f, d)) * env_ad(d, .003, .025)

fx = np.zeros((N, 2)); vo = np.zeros((N, 2)); amb = np.zeros((N, 2))
for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'pop': add(fx, paper_pop(), t, .32 if e.get('s') != 9 else .55, rng.uniform(-.4, .4))
    elif ty == 'tink': add(fx, string_tink(), t, .08, rng.uniform(-.5, .5))
    elif ty == 'page': add(fx, page_turn(max(.4, e.get('d', .8))), t, .45, .15)
    elif ty == 'glow': add(fx, glow(e['d']), t, .07)
    elif ty == 'whoosh': add(fx, whoosh(.7, 1), t, .4)
    elif ty == 'cut': add(fx, cut_paper(), t, .4)
    elif ty == 'poof': add(fx, poof(), t, .25, rng.uniform(-.3, .3))
    elif ty == 'tab': add(fx, tab_slide(e['d']), t, .3, -.3)
    elif ty == 'slide': add(fx, strip_slide(e['d']), t, .16, .2)
    elif ty == 'chime': pass                         # the score plays the prism notes
    elif ty == 'tick': add(fx, tick(), t, .2, -.5 + (e.get('n', 0) % 5) * .25)
    elif ty == 'fill': add(fx, sparkle(1.4), t, .18)
    elif ty == 'clack': add(fx, flap(), t, .35, -.4 + .2 * (EV.index(e) % 5))
    elif ty == 'hop': add(fx, hop(), t, .2)
    elif ty == 'scatter': add(fx, scatter(e['d']), t, .3, -.2)
    elif ty == 'warm': pass                          # musical: the score's warm chord
    elif ty == 'creak': add(fx, creak(1.1), t, .35, -.2)
    elif ty == 'thump': add(fx, thump(.8, 70), t, .9)
    elif ty == 'sparkle': add(fx, sparkle(e['d']), t, .15, .2)
    elif ty == 'blip': add(fx, blip(e['who']), t, .1, -.25 if e['who'] == 'girl' else .25)
    elif ty == 'step': add(fx, step(), t, .12)
    else: print('no sound for', ty)

# ---------------- narration (start times from story.js) ----------------
story = open(os.path.join(D, 'story.js'), encoding='utf-8').read()
voice_env = np.zeros(N)
for vid, t0 in re.findall(r"\['(n\d+)', ([\d.]+),", story):
    y, sr = sf.read(os.path.join(D, 'voices', vid + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = rs(y, sr, SR); y = hp(y, 90)
    y = compress(norm(y, .9), thr=.3, ratio=3.0)
    t0 = float(t0); add(vo, y, t0, .85, 0)
    s = int(t0 * SR); voice_env[s:s + len(y)] = 1

# ---------------- ambience: room tone; a quiet clock in the real room (opening, ending) ----------------
room = lp(brown(DUR), 900) * .02
amb += np.stack([room, np.roll(room, 311)], 1)
for k in range(int(DUR / .625)):
    t = k * .625
    if 5.0 <= t < 7.5 or t >= 52.5: add(amb, clack(1.1, 1)[:int(.1 * SR)], t, .03, -.6)

# ---------------- music + ducking ----------------
mus, msr = sf.read(os.path.join(D, 'music', 'score.wav')); mus = rs(mus, msr, SR)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
k = int(.15 * SR); sm = np.convolve(voice_env, np.ones(k) / k, 'same')
mus = mus * (1 - sm * (1 - 10 ** (-8 / 20)))[:, None]

def gate(buf, a, b, keep=0.0, fade=.03):
    s, e = int(a * SR), int(b * SR); f = int(fade * SR); m = np.ones(N); m[s:e] = keep
    m[max(0, s - f):s] = np.linspace(1, keep, min(f, s)); m[e:e + f] = np.linspace(keep, 1, len(m[e:e + f])); buf *= m[:, None]
gate(fx, HUSH[0], HUSH[1] - .01)   # the held breath: room tone alone

mix = mus * .85 + fx * .9 + vo + amb
mix = np.stack([limit(mix[:, 0], .95), limit(mix[:, 1], .95)], 1)   # limit each channel on its own
sf.write(os.path.join(D, 'mix.wav'), mix.astype(np.float32), SR)
print('mix.wav', mix.shape, 'peak', float(np.abs(mix).max()))
