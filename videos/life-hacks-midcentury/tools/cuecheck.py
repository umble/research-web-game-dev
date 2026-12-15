"""Cue check: picture events (events.json) vs the 120 BPM grid and the score's hits (music/hits.json). Run after events.mjs + music/score.py."""
import json, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
E = json.load(open(os.path.join(D, 'events.json')))['ev']; H = json.load(open(os.path.join(D, 'music', 'hits.json')))
beat = 0.5; hits = [h['t'] for h in H['hits']]
KEY = {'stamp', 'snap', 'lid_twist', 'wood_tap', 'door_thunk', 'ding', 'clip_snap', 'bread_press', 'tick', 'iris', 'wood_block'}
bad = 0
for e in E:
    if e['type'] not in KEY: continue
    g = round(e['t'] / (beat / 2)) * beat / 2; eg = (e['t'] - g) * 1000
    nh = min(hits, key=lambda h: abs(h - e['t'])); eh = (e['t'] - nh) * 1000
    ok = abs(eg) <= 42 or abs(eh) <= 42
    bad += not ok
    print(f"{'OK ' if ok else 'OFF'} {e['t']:7.3f} {e['type']:12s} grid {eg:+6.1f} ms   nearest hit {nh:7.3f} ({eh:+6.1f} ms)")
print('silences in score:', H.get('silences')); print('off-grid:', bad)
