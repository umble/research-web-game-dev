// Makes the game's sound effects as small WAV files in src/audio/sfx/.
// They are synthesised here from simple tones and noise, so they are this project's own work,
// released under CC0 1.0 (see src/audio/sfx/CREDITS.md). Run it again after changing a recipe:
//   node scripts/make-sounds.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SAMPLE_RATE = 22050;
const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "audio", "sfx");

/** A seeded random number generator, so every run makes the same files. */
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `seconds` of silence to mix into. */
const buffer = (seconds) => new Float32Array(Math.round(seconds * SAMPLE_RATE));

/** Attack/decay envelope: rises over `attack` seconds, then falls to 0 at `length` with the given curve. */
function envelope(t, length, attack = 0.005, curve = 2) {
  if (t < attack) return t / attack;
  return Math.max(0, 1 - (t - attack) / (length - attack)) ** curve;
}

const waves = {
  sine: (phase) => Math.sin(2 * Math.PI * phase),
  square: (phase) => (phase % 1 < 0.5 ? 1 : -1),
  triangle: (phase) => 1 - 4 * Math.abs((phase % 1) - 0.5),
};

/** Add a tone gliding from `from` to `to` Hz (exponentially) into `out`, starting at `start` seconds. */
function tone(out, { start = 0, length, from, to = from, wave = "sine", gain = 0.5, attack, curve }) {
  const first = Math.round(start * SAMPLE_RATE);
  const count = Math.round(length * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < count && first + i < out.length; i++) {
    const t = i / SAMPLE_RATE;
    const frequency = from * (to / from) ** (t / length);
    phase += frequency / SAMPLE_RATE;
    out[first + i] += waves[wave](phase) * gain * envelope(t, length, attack, curve);
  }
}

/** Add noise, low-passed by a one-pole filter whose cutoff glides from `from` to `to` Hz. */
function noise(out, { start = 0, length, from, to = from, gain = 0.5, seed = 1, attack, curve }) {
  const next = random(seed);
  const first = Math.round(start * SAMPLE_RATE);
  const count = Math.round(length * SAMPLE_RATE);
  let y = 0;
  for (let i = 0; i < count && first + i < out.length; i++) {
    const t = i / SAMPLE_RATE;
    const cutoff = from * (to / from) ** (t / length);
    const a = 1 - Math.exp((-2 * Math.PI * cutoff) / SAMPLE_RATE);
    y += a * (next() * 2 - 1 - y);
    out[first + i] += y * gain * envelope(t, length, attack, curve);
  }
}

const recipes = {
  jump(out) {
    tone(out, { length: 0.18, from: 280, to: 760, wave: "square", gain: 0.18, curve: 1.5 });
    tone(out, { length: 0.18, from: 280, to: 760, wave: "sine", gain: 0.35, curve: 1.5 });
  },
  slide(out) {
    noise(out, { length: 0.32, from: 600, to: 2500, gain: 1.4, attack: 0.06, curve: 1.5, seed: 7 });
  },
  hit(out) {
    tone(out, { length: 0.25, from: 160, to: 45, wave: "sine", gain: 0.8, curve: 2 });
    noise(out, { length: 0.12, from: 3000, to: 400, gain: 1.2, curve: 2, seed: 3 });
  },
  coin(out) {
    tone(out, { length: 0.06, from: 988, wave: "square", gain: 0.16, curve: 0.5 });
    tone(out, { start: 0.06, length: 0.22, from: 1319, wave: "square", gain: 0.16, curve: 2 });
  },
  powerUp(out) {
    [523, 659, 784, 1047].forEach((from, i) => {
      tone(out, { start: i * 0.07, length: 0.16, from, wave: "triangle", gain: 0.4, curve: 1.5 });
    });
    tone(out, { start: 0.28, length: 0.25, from: 1047, to: 1568, wave: "sine", gain: 0.2, curve: 2 });
  },
  fall(out) {
    tone(out, { length: 0.7, from: 900, to: 140, wave: "triangle", gain: 0.45, curve: 1.2 });
    noise(out, { start: 0.45, length: 0.25, from: 300, to: 80, gain: 1.2, seed: 11 });
  },
  finish(out) {
    const notes = [523, 659, 784];
    notes.forEach((from, i) => tone(out, { start: i * 0.11, length: 0.14, from, wave: "square", gain: 0.12, curve: 1 }));
    for (const from of [523, 659, 784, 1047]) {
      tone(out, { start: 0.33, length: 0.75, from, wave: "triangle", gain: 0.18, attack: 0.01, curve: 1.5 });
    }
  },
};

const lengths = { jump: 0.2, slide: 0.34, hit: 0.27, coin: 0.3, powerUp: 0.55, fall: 0.72, finish: 1.1 };

/** 16-bit mono PCM WAV bytes for `samples`, peak-normalised to `peak`. */
function wav(samples, peak = 0.8) {
  const max = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round((v / max) * peak * 32767), i * 2));
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const [name, recipe] of Object.entries(recipes)) {
  const out = buffer(lengths[name]);
  recipe(out);
  writeFileSync(join(OUT_DIR, `${name}.wav`), wav(out));
  console.log(`wrote ${name}.wav`);
}
