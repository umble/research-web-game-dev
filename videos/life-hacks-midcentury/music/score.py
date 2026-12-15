"""《Five Little Fixes》 score: a small 1950s cool-jazz combo (original).
vibraphone (chords, one per tip) / flute (fills in the narration gaps) / pizzicato bass / synthesized brushes + finger snaps /
celesta colour (soft glockenspiel + sine partials). Only CC0 samples (VCSL, VSCO 2 CE, Karoryfer): no on-screen credit needed.
120 BPM, 4/4, 46 s = 23 bars, F major. Run: $LIB/.venv/bin/python music/score.py   (LIB = the Lemo-Opuscar library root)
"""
import sys, os, json
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from core.audio import sampler as S
from core.audio.sfx import SR, add

OUT = os.path.dirname(os.path.abspath(__file__))
S.seed(51); rng = np.random.default_rng(51)
B = 0.5; BAR = 4 * B; DUR = 46.0; N = int(round(DUR * SR)); SW = 0.60


def T(bar, beat=0.0, swing=SW):
    """bar counts from 1, beat from 0; x.5 off-beats are swung"""
    whole = np.floor(beat + 1e-9); frac = beat - whole
    if abs(frac - .5) < 1e-6: frac = swing
    return (bar - 1) * BAR + (whole + frac) * B


M = lambda p: S.midi(p) if isinstance(p, str) else p
stems = {k: np.zeros((N, 2), np.float32) for k in ('drums', 'bass', 'vib', 'lead')}
hits = []
def hit(t, label): hits.append(dict(t=round(float(t), 4), label=label))
def jit(ms=5): return float(rng.uniform(-ms, ms)) / 1000
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)


def motor(x, rate=5.0, depth=.3, t0=0.0):
    t = np.arange(len(x)) / SR + t0
    return x * (1 - depth * (.5 + .5 * np.sin(2 * np.pi * rate * t))).astype(np.float32)


def vib(t, pitches, dur, vel=.5, pan=-.25, hard=False, trem=0.0, gain=1.0):
    for i, p in enumerate(pitches if isinstance(pitches, (list, tuple)) else [pitches]):
        x = S.note('vibraphone_hard' if hard else 'vibraphone', M(p), dur, vel=vel)
        if trem: x = motor(x, depth=trem, t0=i * .013)
        add(stems['vib'], x, t, gain, pan + (i - 1.5) * .08)


def vib_run(t0, pitches, step, v0=.3, v1=.55, ring=1.0, pan=-.2):
    for i, p in enumerate(pitches):
        add(stems['vib'], S.note('vibraphone_hard', M(p), ring, vel=v0 + (v1 - v0) * i / max(1, len(pitches) - 1)), t0 + i * step, 1, pan + .4 * i / len(pitches) - .2)


def flute(t, p, beats, vel=.45, stac=False, pan=.2):
    x = S.note('flute_stac', M(p), .2, vel=vel) if stac and M(p) >= 69 else S.note('flute', M(p), max(.12, beats * B * .92), vel=vel, release=.09)
    add(stems['lead'], x, t - .02, 1, pan)


def celesta(t, p, vel=.5, pan=.4):
    g = S.note('glockenspiel', M(p), 2.0, vel=min(.5, vel * .7))
    f = S.hz(M(p)); d = 1.6; tt = np.arange(int(d * SR)) / SR
    s = np.sin(2 * np.pi * f * tt) * np.exp(-tt / .55) + .35 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt / .18)
    s *= np.minimum(1, tt / .002)
    x = np.zeros(max(len(g), len(s)), np.float32); x[:len(g)] += g * .6; x[:len(s)] += (s * .22 * vel).astype(np.float32)
    add(stems['lead'], x, t, 1, pan)


def bass(t, p, beats=.9, vel=.6): add(stems['bass'], S.note('jazz_bass', M(p), max(.1, beats * B), vel=vel, release=.08), t - .015, 1, 0)


def brush_tap(t, v=.5, pan=-.1):
    d = .16; tt = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(tt))
    x = bp(n, 1500, 9000) * np.exp(-tt / .045) + .5 * bp(n, 300, 1200) * np.exp(-tt / .02) + .25 * np.sin(2 * np.pi * 190 * tt) * np.exp(-tt / .03)
    add(stems['drums'], (x / 3.2 * v).astype(np.float32), t, 1, pan)


def brush_sweep(t, d, v=.3, pan=-.15):
    tt = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(tt))
    x = bp(n, 1800, 7500) + .35 * bp(n, 500, 1800)
    add(stems['drums'], (x * np.sin(np.pi * tt / d) ** 1.5 / 4 * v).astype(np.float32), t, 1, pan)


def snap(t, v=.6, pan=.35):
    """finger snap: a bright, very short crack with a little skin body"""
    d = .09; tt = np.arange(int(d * SR)) / SR; n = rng.standard_normal(len(tt))
    x = bp(n, 1800, 6500, 4) * np.exp(-tt / .012) + .35 * np.sin(2 * np.pi * 2100 * tt) * np.exp(-tt / .008)
    add(stems['drums'], (x * v / 2.2).astype(np.float32), t, 1, pan)


def brushes(bar0, bar1, v=.3, half=False):
    for bar in range(bar0, bar1):
        for h in ((0,) if half else (0, 2)): brush_sweep(T(bar, h) + jit(4), (4 if half else 2) * B * 1.05, v * .8)
        for bt in ((2,) if half else (1, 3)):
            brush_tap(T(bar, bt) + jit(4), v * 1.25)
            add(stems['drums'], S.hit('hihat', 'pedal', .35 * v / .3, .3), T(bar, bt) + .004, .45, .45)


def wood(t, v='b', vel=.5): add(stems['drums'], S.hit('woodblock', v, vel), t, .7, -.35)


V = {'Fmaj7': ['E3', 'A3', 'C4', 'F4'], 'Fmaj9': ['E4', 'G4', 'A4', 'C5'], 'F69': ['F3', 'A3', 'D4', 'G4', 'C5'], 'Dm9': ['F3', 'A3', 'C4', 'E4'],
     'Gm7': ['F3', 'Bb3', 'D4'], 'C9': ['Bb3', 'D4', 'E4', 'G4'], 'C13': ['Bb3', 'E4', 'A4'], 'Am7': ['G3', 'C4', 'E4'],
     'Bbmaj7': ['Bb3', 'D4', 'F4', 'A4'], 'Gm9': ['F3', 'Bb3', 'D4', 'A4'], 'D7b9': ['F#3', 'C4', 'Eb4']}
ROOT = {'Fmaj7': 'F2', 'Gm7': 'G2', 'Am7': 'A2', 'Bbmaj7': 'Bb2', 'C9': 'C2', 'Dm9': 'D2', 'Gm9': 'G2', 'C13': 'C2', 'D7b9': 'D2', 'F69': 'F2', 'Fmaj9': 'F2'}


def walk(bar, chord, nxt, vel=.55):
    r = M(ROOT[chord]); tgt = M(ROOT[nxt])
    ns = [r, r + 4 if 'maj' in chord or chord.startswith('C') else r + 3, r + 7, tgt + (1 if tgt < r + 7 else -1)]
    for i, p in enumerate(ns): bass(T(bar, i) + jit(4), p, .88, vel + (.06 if i == 0 else 0))


def halfbass(bar, chord, vel=.55): r = M(ROOT[chord]); bass(T(bar, 0), r, 1.8, vel); bass(T(bar, 2), r + 7, 1.8, vel - .05)


def comp(bar, chord, vel=.3): vib(T(bar, 0) + jit(3), V[chord], 1.4 * B, vel); vib(T(bar, 1.5) + jit(3), V[chord], .6 * B, vel * .8)


# ================= hook (0–4): 0–2 nothing (room tone only, in the mix); finger snaps on 2 and 4 from 2.0
for bt in (0, 1, 2, 3): snap(T(2, bt, .5), .5 if bt % 2 == 0 else .75)
hit(T(2, 0), 'snaps start'); bass(T(2, 3), 'C2', .9, .5)
# ================= card (4–10): band enters on Fmaj7
t = T(3, 0); hit(t, 'band in: Fmaj7')
vib(t, V['Fmaj7'], 3 * B, .5, trem=.25); comp(4, 'Dm9', .26)
for bar, ch, nx in [(3, 'Fmaj7', 'Dm9'), (4, 'Dm9', 'Gm7'), (5, 'Gm7', 'C9')]: walk(bar, ch, nx)
brushes(3, 6, .28)
for b, bt in [(4, 0), (4, 1), (4, 2)]: snap(T(b, bt + .0), .35)
wood(T(4, 0), 'b', .55); hit(T(4, 0), 'woodblock title')
ARP = ['F4', 'A4', 'C5', 'E5', 'G5']
for i in range(5):
    t = 7.0 + i * .5; hit(t, f'stamp {i + 1} vib arp')
    add(stems['vib'], S.note('vibraphone_hard', M(ARP[i]), 1.0, vel=.42 + .05 * i), t, 1, -.3 + .15 * i)
vib(T(5, 2), V['C13'], 1.6 * B, .3)

# ================= the five tips: one vibes chord each on the downbeat of the tip
TIPS = [(10, 'Fmaj7', ['Dm9', 'Gm7'], False), (16, 'Gm7', ['C9', 'Fmaj7'], False), (22, 'Am7', ['D7b9', 'Gm7'], True),
        (28, 'Bbmaj7', ['Gm7', 'C9'], False), (34, 'C9', ['Bbmaj7', 'C9'], True)]
FILL = [['A5', 'G5', 'F5', 'D5', 'C5'], ['Bb5', 'A5', 'G5', 'F5', 'D5'], ['C6', 'B5', 'A5', 'E5', 'G5'], ['D6', 'C6', 'A5', 'F5', 'G5'], ['E5', 'G5', 'Bb5', 'C6', 'E6']]
for k, (t0, ch, prog, half) in enumerate(TIPS):
    bar0 = int(t0 / BAR) + 1
    hit(t0, f'TIP {k + 1} chord {ch}')
    vib(t0, V[ch] + [ch == 'C9' and 'E5' or 'A4'], 3 * B, .6, trem=.28)
    chords = [ch] + prog
    for j in range(3):
        nx = chords[j + 1] if j < 2 else TIPS[k + 1][1] if k < 4 else 'Fmaj7'
        if half: halfbass(bar0 + j, chords[j])
        else: walk(bar0 + j, chords[j], nx)
        if j: comp(bar0 + j, chords[j], .24)
    brushes(bar0, bar0 + 3, .24 if half else .3, half=half)
    # a flute fill in the narration gap (t0 + 4.9 → 5.9)
    for i, p in enumerate(FILL[k]): flute(t0 + 4.9 + i * .22 + jit(3), p, .45 if i < 4 else 1.2, .38, stac=i % 2 == 1)
# tip accents
wood(12.5, 'c', .5); hit(12.5, 'band snap: woodblock')
celesta(13.5, 'C6', .55); hit(13.5, 'lid turns: celesta')
vib(19.0, ['A4', 'D5'], .8, .5, hard=True); brush_tap(19.0, .9); hit(19.0, 'spoon tap')
add(stems['drums'], S.hit('sus_cymbal', 'hit', .28), 24.0, .5, .3); hit(24.0, 'freezer thunk: soft cymbal')
for i in range(6): celesta(25.5 + i * .25, ['E6', 'A6'][i % 2], .25)
celesta(27.0, 'A6', .75); celesta(27.003, 'E6', .4); hit(27.0, 'ding: celesta')
for i, t in enumerate((30.5, 31.0, 31.5)): wood(t, 'abc'[i], .5); hit(t, f'clip {i + 1}: woodblock')
# tip 5: total silence 36.5–37.0 (mask), band back on the press
t = 37.0; hit(t, 'BREAD PRESS: band back in')
vib(t, V['C9'] + ['E5'], 2.5 * B, .66, hard=True, trem=.3); bass(t, 'C2', 1.5, .8); brush_tap(t, 1.0); celesta(t + .4, 'G6', .4)

# ================= checklist (40–46): one beat of room tone (mask 40.0–40.5), then the chords return on the ticks, double feel
RECAP = ['Fmaj7', 'Gm7', 'Am7', 'Bbmaj7', 'C9']
for i, ch in enumerate(RECAP):
    t = 40.5 + i * .5; hit(t, f'tick {i + 1}: {ch}')
    vib(t, V[ch], .45 * B * 2, .58, hard=True); r = M(ROOT[ch])
    bass(t, r, .45, .7); bass(t + .25, r + 12, .4, .5)
    brush_tap(t, .6)
t = 43.0; hit(t, 'final: Dm9 -> Fmaj9 (payoff)')
vib(42.75, V['Dm9'], .5, .35)
vib(t, V['Fmaj9'], 5 * B, .6, trem=.4); bass(t, 'F1', 3.0, .75); celesta(t, 'A6', .6); celesta(t + .002, 'F6', .3)
add(stems['drums'], S.hit('sus_cymbal', 'hit', .3), t, .5, .3)
for k in range(1, 6): vib(t + k * B, ['A4', 'E5'], .5 * B, .2 - .025 * k, trem=.4, gain=.7)
flute(43.5, 'C6', 1.0, .35); flute(44.0, 'A5', 2.6, .33)

# ================= room, masks, bus
ROOM = dict(drums=(.3, .1), bass=(.22, .06), vib=(.45, .2), lead=(.4, .18)); GAIN = dict(drums=.95, bass=1.05, vib=.95, lead=.8)
for k in stems: stems[k] = S.room(stems[k] * GAIN[k], size=ROOM[k][0], mix=ROOM[k][1]).astype(np.float32)
tt = np.arange(N) / SR; mask = np.ones(N)
def cos_fade(a, b): s = (tt >= a) & (tt < b); mask[s] *= .5 + .5 * np.cos(np.pi * (tt[s] - a) / (b - a))
mask[tt < 1.95] = 0
cos_fade(36.30, 36.49); mask[(tt >= 36.49) & (tt < 37.0)] = 0          # total silence before the press
cos_fade(39.80, 39.99); mask[(tt >= 39.99) & (tt < 40.49)] = 0          # room tone alone for one beat
cos_fade(45.3, 46.0)
for k in stems: stems[k] *= mask[:, None].astype(np.float32)
mix = sum(stems.values())
pk = np.abs(mix).max(); g = 10 ** (-1.5 / 20) / max(pk, 1e-9)
for k in stems: stems[k] *= g
mix = sum(stems.values())
os.makedirs(f'{OUT}/stems', exist_ok=True)
sf.write(f'{OUT}/score.wav', mix.astype(np.float32), SR, subtype='PCM_24')
for k, x in stems.items(): sf.write(f'{OUT}/stems/{k}.wav', x.astype(np.float32), SR, subtype='PCM_24')
hits.sort(key=lambda h: h['t'])
json.dump(dict(bpm=120, beat=B, bar=BAR, duration=DUR, silences=[[0, 1.95], [36.49, 37.0], [39.99, 40.49]], hits=hits), open(f'{OUT}/hits.json', 'w'), indent=1)
used = ['vibraphone', 'vibraphone_hard', 'flute', 'flute_stac', 'jazz_bass', 'glockenspiel', 'hihat', 'sus_cymbal', 'woodblock']
open(f'{OUT}/CREDITS_music.txt', 'w').write('Music: "Five Little Fixes", original score generated in code (music/score.py)\n' + '\n'.join(S.credits(used)) + '\n')
print('done', mix.shape, 'peak dBFS', 20 * np.log10(np.abs(mix).max()))
