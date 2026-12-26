import { soundNames, type SoundName } from "./soundEffects";

const urls = import.meta.glob<string>("./sfx/*.wav", { eager: true, query: "?url", import: "default" });

/** Plays the game's sound effects through Web Audio. */
export interface SoundPlayer {
  play(name: SoundName): void;
  /** How loud sounds play, from 0 (silent) to 1. */
  setGain(gain: number): void;
  /** Start audio; browsers only allow it after the player has interacted with the page. Safe to call often. */
  unlock(): void;
}

/** A SoundPlayer that loads the sound files in the background; a sound asked for before its file has loaded is skipped. */
export function createSoundPlayer(): SoundPlayer {
  let context: AudioContext | undefined;
  let master: GainNode | undefined;
  let gain = 1;
  const buffers = new Map<SoundName, AudioBuffer>();

  function start(): AudioContext | undefined {
    if (context) return context;
    if (typeof AudioContext === "undefined") return undefined;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = gain;
    master.connect(context.destination);
    for (const name of soundNames) {
      const url = urls[`./sfx/${name}.wav`];
      if (!url) continue;
      fetch(url)
        .then((response) => response.arrayBuffer())
        .then((data) => context!.decodeAudioData(data))
        .then((buffer) => void buffers.set(name, buffer))
        .catch(() => {
          // Without this sound the game just stays quiet for it.
        });
    }
    return context;
  }

  return {
    play(name) {
      const buffer = buffers.get(name);
      if (!context || !master || !buffer || gain === 0 || context.state !== "running") return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(master);
      source.start();
    },
    setGain(value) {
      gain = value;
      if (master) master.gain.value = value;
    },
    unlock() {
      const ctx = start();
      if (ctx?.state === "suspended") void ctx.resume();
    },
  };
}
