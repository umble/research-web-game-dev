// Subtitle cues for the .srt, from the same timeline the page draws: node tools/cues.mjs > cues.json
// Narration cues as hud.js voCues splits them, plus the kids' bubble lines in brackets.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { VO, BUB } from '../story.js';
const D = fileURLToPath(new URL('..', import.meta.url));
const dur = JSON.parse(fs.readFileSync(D + 'voices/dur.json', 'utf8'));
const out = [];
for (const [id, t0, en, off, en2] of VO) {
  const end = t0 + (dur[id] || 3);
  if (en2) { out.push({ t0, t1: t0 + off, text: en }); out.push({ t0: t0 + off, t1: end + .3, text: en2 }); }
  else out.push({ t0, t1: end + .3, text: en });
}
for (const b of BUB) out.push({ t0: b.t0 ?? b[1], t1: b.t1 ?? b[2], text: `(${(b.who ?? b[0]) === 'girl' ? 'Girl' : 'Boy'}) ${b.text ?? b[3]}` });
process.stdout.write(JSON.stringify(out.sort((a, b) => a.t0 - b.t0), null, 1));
