"""Mix: score (music/score.wav) + Kokoro narration + foley by material + room tone -> mix.wav
Run: $LIB/.venv/bin/python mix.py   (after core/render/events.mjs, core/tts/tts.py and music/score.py)
Foley stays unducked; the music ducks ~8 dB under the voice. Silences: 36.5–37.0 is total (ambience too);
40.0–40.5 keeps room tone alone."""
import sys, os, json, numpy as np, soundfile as sf
from math import gcd
from scipy.signal import resample_poly
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, norm, brown, clack, whoosh, creak, thump, ding, pop, add, compress, limit
D = os.path.dirname(os.path.abspath(__file__))
LANG = os.environ.get('LANG_FILM', 'en'); SUF = '' if LANG == 'en' else '_' + LANG
E = json.load(open(os.path.join(D, f'events{SUF}.json')))
DUR = E['dur']; N = int(round(DUR * SR)); EV = E['ev']; BEAT = 0.5
rng = np.random.default_rng(51)
def rs(y, a, b):
    g = gcd(int(a), int(b)); return y if a == b else resample_poly(y, int(b) // g, int(a) // g, axis=0)
def nz(d): return rng.standard_normal(len(t_(d)))
def sine(f, d): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, len(t_(d))).astype(float)) / SR)
def M(*xs): n = max(len(x) for x in xs); return sum(np.pad(x, (0, n - len(x))) for x in xs)
def env_ad(d, a=.004, tau=.1):
    x = env_exp(d, tau); n = int(a * SR)
    if n: x[:n] *= np.linspace(0, 1, n)
    return x

# ---------------- foley by material ----------------
def squeak(n=0):                   # rubber glove on a metal lid: a pitched, stuttering squeal
    d = .35; tt = t_(d); f = (900 + 300 * n) * (1 + .15 * np.sin(2 * np.pi * 7 * tt))
    return norm(sine(f, d) * (0.5 + .5 * (np.sin(2 * np.pi * 38 * tt) > 0)) * np.sin(np.pi * tt / d) + .2 * bp(nz(d), 1500, 5000) * env_exp(d, .1))
def glass_creak(): c = creak(.5); return norm(bp(c, 600, 4000))
def slip(): d = .18; return norm(M(bp(nz(d), 2000, 7000) * env_exp(d, .03), sine(np.linspace(1200, 500, len(t_(d))), d) * env_exp(d, .05) * .4))
def stamp():
    d = .3; tt = t_(d); return norm(sine(140 * (1 - .4 * tt), d) * env_exp(d, .035) + lp(nz(d), 1800) * env_exp(d, .012) * .9)
def paper_swish(d=.3): return norm(bp(nz(d), 1800, 8000)) * np.sin(np.pi * t_(d) / d) ** 2
def pen_write(d=.5): return norm(bp(nz(d), 2000, 7000) * (0.5 + .5 * np.abs(np.sin(2 * np.pi * 11 * t_(d))))) * np.sin(np.pi * t_(d) / d)
def pen_tick():                    # a quick two-stroke tick with a pencil
    a = pen_write(.08); b = pen_write(.16); x = np.zeros(int(.3 * SR)); x[:len(a)] += a * .7; o = int(.09 * SR); x[o:o + len(b)] += b; return norm(x)
def wood_block(): return norm(M(clack(.8, 1)[:int(.14 * SR)], thump(.5, 110)[:int(.14 * SR)] * .5))
def stretch(d=.5): tt = t_(d); return norm(sine(np.linspace(180, 420, len(tt)), d) * (0.6 + .4 * np.sin(2 * np.pi * 23 * tt)) + .2 * bp(nz(d), 300, 1500)) * np.sin(np.pi * tt / d) ** .5
def rubber_snap(): d = .2; tt = t_(d); return norm(M(bp(nz(d), 800, 5000) * env_exp(d, .01), sine(260 * (1 - .5 * tt), d) * env_exp(d, .05) * .7))
def lid_twist(): d = .4; return norm(bp(nz(d), 300, 3000) * (0.4 + .6 * (rng.random(len(t_(d))) > .85)) * env_ad(d, .02, .2))
def lid_pop(): d = .25; tt = t_(d); return norm(M(sine(520 * (1 + 2 * np.exp(-tt / .01)), d) * env_exp(d, .03), hp(nz(d), 2000) * env_exp(d, .006) * .8))
def simmer(d): x = bp(nz(d), 400, 3000) * (rng.random(len(t_(d))) > .996) * 6 + lp(brown(d), 600) * .3; return norm(lp(x, 3500)) * np.minimum(1, t_(d) / .5)
def boil_rise(d): tt = t_(d); x = bp(nz(d), 300, 2500) * (rng.random(len(tt)) > (.99 - .02 * tt / d)) * 5; return norm(lp(x, 3000)) * np.linspace(.3, 1, len(tt))
def wood_tap(): return norm(M(clack(1.0, 1)[:int(.12 * SR)], thump(.4, 180)[:int(.12 * SR)] * .4))
def settle(d): tt = t_(d); return norm(lp(nz(d), 900)) * np.exp(-tt / (d * .4)) * .6
def freezer_hum(d): tt = t_(d); return norm(sine(60, d) * .5 + sine(120, d) * .3 + lp(brown(d), 300) * .4) * np.minimum(1, tt / .3)
def wet_slap(): d = .22; return norm(M(lp(nz(d), 1200) * env_exp(d, .02), bp(nz(d), 2000, 6000) * env_exp(d, .05) * .3))
def scrape(d=.4): return norm(bp(nz(d), 300, 2400) * (0.6 + .4 * np.abs(np.sin(2 * np.pi * 31 * t_(d))))) * np.sin(np.pi * t_(d) / d) ** .7
def door_thunk(): d = .4; return norm(M(thump(.4, 70)[:int(d * SR)], lp(nz(d), 500) * env_exp(d, .05) * .6, clack(.6, 1)[:int(.08 * SR)] * .3))
def door_open(): d = .3; return norm(M(bp(nz(d), 200, 1500) * env_ad(d, .01, .08), sine(90, d) * env_exp(d, .06) * .4))
def timer_run(d):
    x = np.zeros(int(d * SR)); k = norm(clack(1.8, 1)[:int(.03 * SR)])
    for i in range(int(d / .065)): o = int(i * .065 * SR); x[o:o + len(k)] += k[:len(x) - o] * (.6 + .4 * (i % 2))
    return norm(x)
def shimmer(): d = 1.0; tt = t_(d); return norm(sum(sine(f, d) * env_exp(d, .25) * (rng.random(len(tt)) > .7) for f in (3520, 4186, 4699)))
def cable_slide(d): return norm(bp(nz(d), 200, 1800) * (0.5 + .5 * np.sin(2 * np.pi * 9 * t_(d)))) * np.sin(np.pi * t_(d) / d)
def clip_snap(n=0): d = .15; return norm(M(clack(1.4 + .1 * n, 1)[:int(d * SR)], hp(nz(d), 3000) * env_exp(d, .004) * .6))
def tinkle():
    d = .8; x = np.zeros(len(t_(d)))
    for i in range(7):
        f = 3000 + rng.random() * 3000; dd = .25; s = sine(f, dd) * env_exp(dd, .04) + sine(f * 2.7, dd) * env_exp(dd, .02) * .4
        o = int(rng.random() * .5 * SR); x[o:o + len(s)] += s[:len(x) - o] * (.5 + .5 * rng.random())
    return norm(x)
def bread_press(): d = .35; return norm(M(lp(nz(d), 700) * env_ad(d, .03, .12), thump(.3, 90)[:int(d * SR)] * .3))
def iris(d): tt = t_(d); return norm(bp(nz(d), 1000, 6000) * np.linspace(1, .2, len(tt))) * np.sin(np.pi * tt / d)

fx = np.zeros((N, 2)); vo = np.zeros((N, 2)); amb = np.zeros((N, 2))
for e in EV:
    t, ty, gn, pan = e['t'], e['type'], e.get('gain', 1.0), e.get('pan', 0.0)
    if ty == 'vo': continue
    elif ty == 'squeak': add(fx, squeak(e.get('n', 0)), t, .3, pan)
    elif ty == 'glass_creak': add(fx, glass_creak(), t, .25, pan)
    elif ty == 'slip': add(fx, slip(), t, .35, pan)
    elif ty == 'pop': add(fx, pop(1), t, .28 * gn, .3)
    elif ty == 'paper_swish': add(fx, paper_swish(.3), t, .35 * gn, pan)
    elif ty == 'pen_write': add(fx, pen_write(e.get('dur', .5)), t, .2, -.3)
    elif ty == 'wood_block': add(fx, wood_block(), t, .45)
    elif ty == 'stamp': add(fx, stamp(), t, .7 * gn, -.3 + .15 * e.get('n', 2))
    elif ty == 'iris': add(fx, iris(e.get('dur', .45)), t, .25)
    elif ty == 'slide': add(fx, paper_swish(.25), t, .18 * gn, -.4)
    elif ty == 'stretch': add(fx, stretch(e.get('dur', .5)), t, .3, .3)
    elif ty == 'snap': add(fx, rubber_snap(), t, .7, .2)
    elif ty == 'lid_twist': add(fx, lid_twist(), t, .45, .2)
    elif ty == 'lid_pop': add(fx, lid_pop(), t, .5, .2)
    elif ty == 'simmer': add(amb, simmer(e['dur']), t, .12)
    elif ty == 'boil_rise': add(fx, boil_rise(e['dur']), t, .3)
    elif ty == 'whoosh': add(fx, whoosh(e.get('dur', .3), 1), t, .3 * gn)
    elif ty == 'wood_tap': add(fx, wood_tap(), t, .75, .1)
    elif ty == 'settle': add(fx, settle(e['dur']), t, .25)
    elif ty == 'freezer_hum': add(amb, freezer_hum(e['dur']), t, .06, .3)
    elif ty == 'wet_slap': add(fx, wet_slap(), t, .55, -.2)
    elif ty == 'scrape': add(fx, scrape(e.get('dur', .4)), t, .3, .2)
    elif ty == 'door_thunk': add(fx, door_thunk(), t, .8, .35)
    elif ty == 'door_open': add(fx, door_open(), t, .4, .35)
    elif ty == 'timer_run': add(fx, timer_run(e['dur']), t, .18, -.3)
    elif ty == 'ding': add(fx, ding(1), t, .35 * gn, -.2)
    elif ty == 'shimmer': add(fx, shimmer(), t, .12, .2)
    elif ty == 'cable_slide': add(fx, cable_slide(e['dur']), t, .3, 0)
    elif ty == 'clip_snap': add(fx, clip_snap(e.get('n', 0)), t, .65, pan)
    elif ty == 'tinkle': add(fx, tinkle(), t, .3 * gn, -.1)
    elif ty == 'bread_press': add(fx, bread_press(), t, .6)
    elif ty == 'flip': add(fx, paper_swish(.2), t, .2, .3)
    elif ty == 'tick': add(fx, pen_tick(), t, .4, .4)
    else: print('no sound for', ty)

# ---------------- narration ----------------
voice_env = np.zeros(N)
for e in EV:
    if e['type'] != 'vo': continue
    y, sr = sf.read(os.path.join(D, 'voices' + SUF, e['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = rs(y, sr, SR)
    y = compress(norm(y, .9), thr=.3, ratio=3.0)
    add(vo, y, e['t'], .85, 0)
    s = int(e['t'] * SR); voice_env[s:s + len(y)] = 1

# ---------------- ambience: warm room tone + a quiet mantel clock on the beat ----------------
room = lp(brown(DUR), 900) * .018
amb += np.stack([room, np.roll(room, 311)], 1)
for k in range(int(DUR / BEAT)):
    t = k * BEAT
    if t < 4.0 or 40.0 <= t < 40.5: add(amb, clack(1.1, 1)[:int(.1 * SR)], t, .035, -.6)

# ---------------- music + ducking ----------------
mus, msr = sf.read(os.path.join(D, 'music', 'score.wav'))
mus = rs(mus, msr, SR)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
k = int(.12 * SR); sm = np.convolve(voice_env, np.ones(k) / k, 'same')
mus = mus * (1 - sm * (1 - 10 ** (-8 / 20)))[:, None]

def gate(buf, a, b, keep=0.0, fade=.03):
    s, e = int(a * SR), int(b * SR); f = int(fade * SR); m = np.ones(N); m[s:e] = keep
    m[max(0, s - f):s] = np.linspace(1, keep, min(f, s)); m[e:e + f] = np.linspace(keep, 1, len(m[e:e + f])); buf *= m[:, None]
gate(amb, 36.5, 37.0); gate(fx, 36.5, 37.0); gate(vo, 36.5, 37.0)      # total silence before the press
gate(fx, 39.98, 40.45)                                                 # room tone alone at the card's return

mix = mus * .85 + fx * .9 + vo + amb
mix = limit(mix, .95)
sf.write(os.path.join(D, f'mix{SUF}.wav'), mix.astype(np.float32), SR)
print('mix.wav', mix.shape, 'peak', float(np.abs(mix).max()))
