""""Why Is the Sky Blue?" score: a whimsical paper-theatre band (original, generated in code).
music box (theme, opening and ending) / glockenspiel / pizzicato strings / clarinet / synthesized brushes. CC0 samples only.
96 BPM, 4/4, 56.25 s = 22.5 bars. Keys follow the spreads: bedroom F, sunlight G, air A minor -> A major at the fill, sunset F, home F.
Run: $LIB/.venv/bin/python music/score.py   (LIB = the Lemo-Opuscar library root)
"""
import sys, os, json
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from core.audio import sampler as S
from core.audio import pluck as PL
from core.audio.sfx import SR, add

OUT = os.path.dirname(os.path.abspath(__file__))
S.seed(7); rng = np.random.default_rng(7)
B = 0.625; BAR = 4 * B; DUR = 56.25; N = int(round(DUR * SR))
HUSH = (32.1, 33.125); FILL = 33.125
def T(bar, beat=0.0): return (bar - 1) * BAR + beat * B
M = lambda p: S.midi(p) if isinstance(p, str) else p
stems = {k: np.zeros((N, 2), np.float32) for k in ('box', 'glock', 'pizz', 'clar', 'drums')}
hits = []
def hit(t, label): hits.append(dict(t=round(float(t), 4), label=label))
def jit(ms=4): return float(rng.uniform(-ms, ms)) / 1000
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)

def box(t, p, vel=.6, pan=.1): add(stems['box'], PL.pluck('music_box', M(p), 2.2, vel), t + jit(3), .9, pan)
def glock(t, p, vel=.5, pan=.3, ring=2.0): add(stems['glock'], S.note('glockenspiel', M(p), ring, vel=vel), t + jit(3), 1, pan)
def pizz(t, ps, vel=.5, pan=-.2, inst='violins_pizz'):
    for i, p in enumerate(ps if isinstance(ps, (list, tuple)) else [ps]): add(stems['pizz'], S.note(inst, M(p), .5, vel=vel), t + jit(4) + i * .008, 1, pan + i * .1)
def cello(t, p, vel=.55): add(stems['pizz'], S.note('cellos_pizz', M(p), .8, vel=vel), t + jit(3), 1, -.05)
def clar(t, p, beats, vel=.4, pan=.25):
    st = beats < .6
    add(stems['clar'], S.note('clarinet_stac' if st else 'clarinet', M(p), max(.15, beats * B * .95), vel=vel, release=.12), t - .015, 1, pan)
def brush_tap(t, v=.5, pan=-.1):
    d = .16; tt = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(tt))
    x = bp(n, 1500, 9000) * np.exp(-tt / .045) + .5 * bp(n, 300, 1200) * np.exp(-tt / .02)
    add(stems['drums'], (x / 3.2 * v).astype(np.float32), t, 1, pan)
def brush_sweep(t, d, v=.3, pan=-.15):
    tt = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(tt))
    add(stems['drums'], ((bp(n, 1800, 7500) + .35 * bp(n, 500, 1800)) * np.sin(np.pi * tt / d) ** 1.5 / 4 * v).astype(np.float32), t, 1, pan)
def brushes(b0, b1, v=.3):
    for bar in range(b0, b1):
        for h in (0, 2): brush_sweep(T(bar, h) + jit(), 2 * B * 1.05, v * .8)
        for bt in (1, 3): brush_tap(T(bar, bt) + jit(), v * 1.2)

CH = {'F': ['F3', 'A3', 'C4'], 'Dm': ['D3', 'F3', 'A3'], 'Bb': ['Bb2', 'D3', 'F3'], 'C': ['C3', 'E3', 'G3'], 'G': ['G3', 'B3', 'D4'], 'Em': ['E3', 'G3', 'B3'],
      'D': ['D3', 'F#3', 'A3'], 'Am': ['A3', 'C4', 'E4'], 'E': ['E3', 'G#3', 'B3'], 'A': ['A3', 'C#4', 'E4'], 'F_': ['F3', 'A3', 'C4', 'E4'], 'Gm': ['G3', 'Bb3', 'D4']}
RT = {'F': 'F2', 'Dm': 'D2', 'Bb': 'Bb1', 'C': 'C2', 'G': 'G2', 'Em': 'E2', 'D': 'D2', 'Am': 'A2', 'E': 'E2', 'A': 'A2', 'F_': 'F2', 'Gm': 'G2'}
def groove(bar, ch, vel=.45, eighths=False, six=False):
    cello(T(bar, 0), RT[ch], vel + .1); cello(T(bar, 2), M(RT[ch]) + 7, vel)
    if six:
        for k in range(16): pizz(T(bar, k / 4), [CH[ch][k % 3]], vel * (.55 + .25 * (k % 4 == 0)), pan=-.3 + .2 * (k % 3))
    elif eighths:
        for k in range(8): pizz(T(bar, k / 2), [CH[ch][(k + 1) % 3]], vel * (.6 + .2 * (k % 2 == 0)))
    else:
        for bt in (1, 3): pizz(T(bar, bt), CH[ch], vel * .8)

THEME = [(0, 'C6', 1), (1, 'A5', 1), (2, 'F5', 1), (3, 'A5', 1), (4, 'G5', 1), (5, 'Bb5', .5), (5.5, 'A5', .5), (6, 'G5', 1), (7, 'E5', 1)]
def theme(t0, shift=0, inst='box', vel=.55):
    for b, p, d in THEME:
        if inst == 'box': box(t0 + b * B, M(p) + shift, vel)
        else: glock(t0 + b * B, M(p) + shift, vel * .8)

# ===== bars 1–2 (0–5): music box alone, inside the little book
hit(0.0, 'music box theme')
theme(T(1, 0) + .02, vel=.5)
box(T(3, 0) - .01, 'F5', .5)
# ===== bars 3–4 (5–10): the band enters softly in F
hit(T(3), 'band in (F)')
for bar, ch in [(3, 'F'), (4, 'Bb')]: groove(bar, ch, .38)
clar(T(3, 0), 'A4', 3.5, .3); clar(T(4, 0), 'Bb4', 2, .3); clar(T(4, 2), 'C5', 2, .32)
theme(T(3, 0), inst='glock', vel=.42)
# ===== bar 5 (10–12.5): the glow, a rising shimmer, the dive
hit(10.0, 'glow: rising glock arpeggio')
for i, p in enumerate(['F5', 'A5', 'C6', 'F6', 'A6', 'C7']): glock(10.0 + i * B / 2, p, .3 + .05 * i, pan=-.4 + .15 * i)
groove(5, 'C', .32); clar(T(5, 0), 'G4', 1.8, .3); clar(T(5, 2), 'E5', 1.2, .35)
# ===== bars 6–9 (12.5–22.5): sunlight, G major
hit(12.5, 'SUNLIGHT: G major, brushes in')
glock(12.75, 'D6', .55); glock(12.753, 'G6', .4)
for bar, ch in [(6, 'G'), (7, 'Em'), (8, 'C'), (9, 'D')]: groove(bar, ch, .44, eighths=bar >= 8)
brushes(6, 10, .26)
theme(T(6, 0), 2, inst='glock', vel=.5)
clar(T(7, 0), 'B4', 2, .32); clar(T(7, 2), 'D5', 2, .34); clar(15.625, 'G5', .5, .35); hit(15.625, 'sun tab: clarinet pip')
for i, p in enumerate(['G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F#6']):
    t = 18.75 + i * B / 2; glock(t, p, .48 + .03 * i, pan=-.45 + .15 * i); hit(t, f'prism strip {i + 1}')
glock(21.0, 'G6', .6); glock(21.003, 'D6', .45); pizz(21.0, CH['G'], .6); hit(21.0, 'Whoa!')
# ===== bars 10–13 (22.5–32.5): the air, A minor; eighths, then sixteenths when the blue bounces
hit(22.5, 'page turn: AIR, A minor')
for bar, ch in [(10, 'Am'), (11, 'F')]: groove(bar, ch, .4, eighths=True)
for bar, ch in [(12, 'Dm'), (13, 'E')]: groove(bar, ch, .44, six=True)
hit(28.75, 'bounce: pizzicato doubles')
brushes(10, 14, .24)
for i, (b, p) in enumerate([(0, 'E5'), (1, 'C5'), (2, 'A4'), (3, 'B4')]): clar(T(10, 0) + i * BAR / 2, p, 2, .3)
for k in range(12): glock(28.75 + k * B / 2, ['E6', 'B5', 'C6', 'A5', 'D6', 'G#5'][k % 6], .25, pan=-.5 + (k % 5) * .25, ring=.7)
# bar 14 beat 0–1: HUSH (masked); beat 2: the FILL
hit(FILL, 'FILL: A major, loudest hit')
glock(FILL, 'A6', .8); glock(FILL + .002, 'E6', .6); glock(FILL + .004, 'C#6', .55)
pizz(FILL, ['A3', 'C#4', 'E4', 'A4'], .8); cello(FILL, 'A1', .8); clar(FILL, 'C#5', 3.5, .45)
add(stems['drums'], S.hit('sus_cymbal', 'hit', .4), FILL, .6, .3)
for bar, ch in [(15, 'A'), (16, 'D')]: groove(bar, ch, .42, eighths=True)
brushes(15, 16, .26)
theme(T(15, 0), 4, inst='glock', vel=.55)
glock(36.75, 'E6', .4); glock(36.75 + B / 2, 'A6', .45); hit(36.75, 'raining blue')
# ===== bars 17–20 (40–50): sunset, F major; half-time, clarinet descending
hit(40.0, 'SUNSET: F major, clarinet descends')
for bar, ch in [(17, 'F'), (18, 'Dm')]: groove(bar, ch, .36)
for i, p in enumerate(['C6', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5']): clar(40.0 + i * B, p, 1.0 if i < 6 else 2.5, .36)
hit(45.0, 'orange arrives: warm Bbmaj7')
pizz(45.0, ['Bb3', 'D4', 'F4', 'A4'], .55); cello(45.0, 'Bb1', .65); glock(45.0, 'F6', .5); glock(45.003, 'A5', .35); clar(45.0, 'D5', 3, .38)
groove(20, 'C', .38); brushes(17, 21, .2)
glock(46.25, 'C6', .45); glock(46.25 + B / 2, 'F6', .5); hit(46.25, 'sunsets are orange!')
# ===== bars 21–23 (50–56.25): home; thin to the music box; one last note for the card
hit(50.0, 'home: music box theme')
theme(T(21, 0), vel=.45); groove(21, 'F', .26)
box(53.75, 'F4', .5); hit(53.75, 'book closes')
box(54.375, 'C6', .62); box(54.378, 'F5', .4); hit(54.375, 'card stays up: last note')

# ===== room, masks, bus
ROOM = dict(box=(.45, .22), glock=(.5, .2), pizz=(.35, .14), clar=(.45, .2), drums=(.3, .1)); GAIN = dict(box=.9, glock=.75, pizz=1.0, clar=.85, drums=.9)
for k in stems: stems[k] = S.room(stems[k] * GAIN[k], size=ROOM[k][0], mix=ROOM[k][1]).astype(np.float32)
tt = np.arange(N) / SR; mask = np.ones(N)
def cos_fade(a, b): s = (tt >= a) & (tt < b); mask[s] *= .5 + .5 * np.cos(np.pi * (tt[s] - a) / (b - a))
cos_fade(HUSH[0] - .2, HUSH[0]); mask[(tt >= HUSH[0]) & (tt < FILL)] = 0
cos_fade(DUR - 1.0, DUR)
for k in stems: stems[k] *= mask[:, None].astype(np.float32)
mix = sum(stems.values())
g = 10 ** (-1.5 / 20) / max(np.abs(mix).max(), 1e-9)
for k in stems: stems[k] *= g
mix = sum(stems.values())
os.makedirs(f'{OUT}/stems', exist_ok=True)
sf.write(f'{OUT}/score.wav', mix.astype(np.float32), SR, subtype='PCM_24')
hits.sort(key=lambda h: h['t'])
json.dump(dict(bpm=96, beat=B, bar=BAR, duration=DUR, silences=[list(HUSH)], hits=hits), open(f'{OUT}/hits.json', 'w'), indent=1)
used = ['glockenspiel', 'violins_pizz', 'cellos_pizz', 'clarinet', 'clarinet_stac', 'sus_cymbal']
open(f'{OUT}/CREDITS_music.txt', 'w').write('Music: original score generated in code (music/score.py); music box = physical model (pluck.py)\n' + '\n'.join(S.credits(used)) + '\n')
print('done', mix.shape, 'peak dBFS', 20 * np.log10(np.abs(mix).max()))
