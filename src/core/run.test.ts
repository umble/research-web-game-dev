import { describe, expect, it } from "vitest";
import { startRun } from "./run";
import type { Level } from "./level";

const straightLevel: Level = {
  id: "test-straight",
  speed: 10,
  track: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1000 }], width: 6 },
};

const noInput = { steer: 0 };

describe("Run simulation", () => {
  it("runs the Runner forward at the Level's speed with no input", () => {
    const run = startRun(straightLevel);

    run.step(1, noInput);

    expect(run.state.distance).toBeCloseTo(10);
    expect(run.state.offset).toBe(0);
    expect(run.state.status).toBe("running");
  });

  it("steers the Runner sideways at the side speed, right for positive steer", () => {
    const run = startRun(straightLevel, { tuning: { sideSpeed: 4 } });

    run.step(0.5, { steer: 1 });
    expect(run.state.offset).toBeCloseTo(2);

    run.step(0.25, { steer: -1 });
    expect(run.state.offset).toBeCloseTo(1);
  });

  it("caps sideways speed: steering harder than full does not move faster", () => {
    const run = startRun(straightLevel, { tuning: { sideSpeed: 4 } });

    run.step(0.5, { steer: 5 });

    expect(run.state.offset).toBeCloseTo(2);
  });

  it("keeps the whole Runner within the Track's width when steering hard", () => {
    // Track width 6, Runner width 1: the Runner's centre can reach ±2.5.
    const run = startRun(straightLevel, { tuning: { sideSpeed: 4, runnerWidth: 1 } });

    run.step(5, { steer: 1 });
    expect(run.state.offset).toBeCloseTo(2.5);

    run.step(5, { steer: -1 });
    expect(run.state.offset).toBeCloseTo(-2.5);
  });

  it("gives the same result whatever the frame rate", () => {
    const steady = startRun(straightLevel);
    const jittery = startRun(straightLevel);
    const input = { steer: 0.5 };

    for (let i = 0; i < 120; i++) steady.step(1 / 60, input);
    const jitteryFrames = [0.004, 0.031, 0.0167, 0.05, 0.0083];
    let elapsed = 0;
    for (let i = 0; elapsed < 2 - 1e-9; i++) {
      const dt = Math.min(jitteryFrames[i % jitteryFrames.length]!, 2 - elapsed);
      jittery.step(dt, input);
      elapsed += dt;
    }

    expect(jittery.state.distance).toBeCloseTo(steady.state.distance, 6);
    expect(jittery.state.offset).toBeCloseTo(steady.state.offset, 6);
  });
});
