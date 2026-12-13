import { describe, expect, it } from "vitest";
import type { Level } from "./level";
import { startRun, type Run, type RunInput } from "./run";

const level: Level = {
  id: "test-fork",
  speed: 10,
  finishLine: 200,
  track: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -300 }], width: 6, sideWalls: [{ side: "both", from: 0, to: 300 }] },
  patterns: [
    {
      at: 0,
      pattern: { id: "p", obstacles: [{ kind: "block", at: 40, offset: 0, width: 2 }], coins: [{ at: 20, offset: 0, height: 0.4 }] },
    },
  ],
};

function drive(run: Run, seconds: number, input: RunInput): void {
  for (let t = 0; t < seconds - 1e-9; t += 0.05) run.step(0.05, input);
}

describe("forking a Run", () => {
  it("continues exactly as the original would from the same point", () => {
    const original = startRun(level);
    drive(original, 2.5, { steer: 0 }); // past the Coin at 20 m
    original.step(0.05, { steer: 1, move: "jump" }); // mid-Move and mid-steer

    const fork = original.fork();
    for (const seconds of [0.2, 2]) {
      drive(original, seconds, { steer: 0.3 });
      drive(fork, seconds, { steer: 0.3 });

      expect(fork.state).toEqual(original.state);
      expect(fork.coins).toEqual(original.coins);
    }
  });

  it("goes its own way without changing the original", () => {
    const original = startRun(level);
    drive(original, 1.5, { steer: 0 });
    original.step(0.05, { steer: 0, move: "slide" });
    const before = structuredClone(original.state);
    const coinsBefore = structuredClone(original.coins);

    const fork = original.fork();
    drive(fork, 3, { steer: 0 }); // collects the Coin at 20 m, then into the Block: a Hit

    expect(fork.coins[0]?.collected).toBe(true);
    expect(fork.state.health).toBe(original.state.health - 1);
    expect(original.state).toEqual(before);
    expect(original.coins).toEqual(coinsBefore);
    original.step(0.05, { steer: 0 });
    expect(original.state.move).toBe("slide"); // its Move was not used up by the fork
  });

  it("keeps the result's Health lost across a fork", () => {
    const original = startRun(level);
    drive(original, 4.5, { steer: 0 }); // Hit the Block at 40 m
    const fork = original.fork();

    const events = [];
    for (let i = 0; i < 400 && fork.state.status === "running"; i++) {
      fork.step(0.05, { steer: 0 });
      events.push(...fork.events);
    }

    expect(events.find((e) => e.type === "finished")).toMatchObject({ result: { healthLost: 1 } });
  });
});
