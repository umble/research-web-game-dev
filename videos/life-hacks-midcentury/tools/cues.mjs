// Subtitle cues straight from the film's timeline: node tools/cues.mjs [en|id] > out/cues.json
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const film = await import(path.join(D, 'film.js'));
const lang = process.argv[2] || 'en';
let durs = {}; try { durs = JSON.parse(fs.readFileSync(path.join(D, lang === 'en' ? 'voices' : `voices_${lang}`, 'dur.json'))); } catch (e) {}
film.setup(durs, lang);
console.log(JSON.stringify(film.srtCues(), null, 1));
