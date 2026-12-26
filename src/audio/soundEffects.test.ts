import { describe, expect, it } from "vitest";
import type { RunEvent, RunResult } from "../core/run";
import { soundFor, soundNames, soundsFor } from "./soundEffects";

const result: RunResult = { coinsCollected: 0, coinsTotal: 0, healthLost: 0, stars: 1 };

describe("sound effects", () => {
  it("plays a sound for each core event", () => {
    const cases: [RunEvent, string | undefined][] = [
      [{ type: "moveStarted", move: "jump" }, "jump"],
      [{ type: "moveStarted", move: "slide" }, "slide"],
      [{ type: "hit", obstacle: "barrier" }, "hit"],
      [{ type: "shieldAbsorbed", obstacle: "block" }, "hit"],
      [{ type: "smashed", obstacle: "overhead", obstacleIndex: 0 }, "hit"],
      [{ type: "coinCollected", coinIndex: 0 }, "coin"],
      [{ type: "powerUpCollected", kind: "magnet", powerUpIndex: 0 }, "powerUp"],
      [{ type: "fall", cause: "gap" }, "fall"],
      [{ type: "finished", result }, "finish"],
      [{ type: "respawn" }, undefined],
      [{ type: "failed" }, undefined],
      [{ type: "moveStarted", move: "dash" }, undefined],
    ];
    for (const [event, sound] of cases) expect(soundFor(event), event.type).toBe(sound);
  });

  it("plays each sound at most once per step", () => {
    const coins: RunEvent[] = [0, 1, 2].map((coinIndex) => ({ type: "coinCollected", coinIndex }));
    expect(soundsFor([...coins, { type: "respawn" }, { type: "fall", cause: "edge" }])).toEqual(["coin", "fall"]);
  });

  it("has a file for every sound", () => {
    const files = Object.keys(import.meta.glob("./sfx/*.wav"));
    expect(files.sort()).toEqual(soundNames.map((name) => `./sfx/${name}.wav`).sort());
  });
});
