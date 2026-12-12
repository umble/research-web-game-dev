import { describe, expect, it } from "vitest";
import { startRun } from "./run";
import type { Level } from "./level";
import { defaultMoves, type Move } from "./moves";

const level: Level = {
  id: "test-moves",
  speed: 10,
  track: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1000 }], width: 6 },
};

const moveTuning = { jumpHeight: 2, jumpDuration: 1, slideDuration: 0.8, slideBodyHeight: 0.6, runnerHeight: 1.6 };
const none = { steer: 0 };

describe("Moves", () => {
  it("jump lifts the Runner along a fixed arc and lands it back on the Track", () => {
    const run = startRun(level, { tuning: moveTuning });

    run.step(0.25, { steer: 0, move: "jump" });
    expect(run.state.move).toBe("jump");
    expect(run.state.height).toBeCloseTo(1.5); // 4·2·0.25·0.75

    run.step(0.25, none);
    expect(run.state.height).toBeCloseTo(2); // peak at half the duration

    run.step(0.5, none);
    expect(run.state.height).toBeCloseTo(0);
    expect(run.state.move).toBeNull();
  });

  it("slide lowers the Runner's body for a fixed time, then stands it back up", () => {
    const run = startRun(level, { tuning: moveTuning });
    expect(run.state.bodyHeight).toBeCloseTo(1.6);

    run.step(0.4, { steer: 0, move: "slide" });
    expect(run.state.move).toBe("slide");
    expect(run.state.bodyHeight).toBeCloseTo(0.6);
    expect(run.state.height).toBe(0);

    run.step(0.4, none);
    expect(run.state.move).toBeNull();
    expect(run.state.bodyHeight).toBeCloseTo(1.6);
  });

  it("cannot jump again in mid-air: the first jump lands on time", () => {
    const run = startRun(level, { tuning: moveTuning });

    run.step(0.5, { steer: 0, move: "jump" });
    run.step(0.25, { steer: 0, move: "jump" });
    run.step(0.25, none);

    expect(run.state.move).toBeNull();
    expect(run.state.height).toBeCloseTo(0);
  });

  it("does not start another Move while one is active", () => {
    const jumping = startRun(level, { tuning: moveTuning });
    jumping.step(0.2, { steer: 0, move: "jump" });
    jumping.step(0.1, { steer: 0, move: "slide" });
    expect(jumping.state.move).toBe("jump");

    const sliding = startRun(level, { tuning: moveTuning });
    sliding.step(0.2, { steer: 0, move: "slide" });
    sliding.step(0.1, { steer: 0, move: "jump" });
    expect(sliding.state.move).toBe("slide");
    expect(sliding.state.height).toBe(0);
  });

  it("keeps a Move request made in a frame shorter than one simulation tick", () => {
    const run = startRun(level, { tuning: moveTuning });

    run.step(0.001, { steer: 0, move: "jump" });
    run.step(0.05, none);

    expect(run.state.move).toBe("jump");
  });

  it("plays a newly registered Move without changes to existing ones", () => {
    const hop: Move = {
      name: "hop",
      canStart: (active) => active === null,
      duration: () => 0.5,
      height: () => 0.3,
      bodyHeight: (_t, tuning) => tuning.runnerHeight,
    };
    const run = startRun(level, { tuning: moveTuning, moves: [...defaultMoves, hop] });

    run.step(0.1, { steer: 0, move: "hop" });

    expect(run.state.move).toBe("hop");
    expect(run.state.height).toBeCloseTo(0.3);
  });

  it("ignores requests for a Move the Runner does not have", () => {
    const run = startRun(level, { tuning: moveTuning });

    run.step(0.1, { steer: 0, move: "backflip" });

    expect(run.state.move).toBeNull();
  });

  it("lets each Move decide when it can start, e.g. a Move that only starts mid-jump", () => {
    const airDash: Move = {
      name: "airDash",
      canStart: (active) => active === "jump",
      duration: () => 0.2,
      height: () => 1,
      bodyHeight: (_t, tuning) => tuning.runnerHeight,
    };
    const run = startRun(level, { tuning: moveTuning, moves: [...defaultMoves, airDash] });

    run.step(0.1, { steer: 0, move: "airDash" });
    expect(run.state.move).toBeNull();

    run.step(0.2, { steer: 0, move: "jump" });
    run.step(0.05, { steer: 0, move: "airDash" });
    expect(run.state.move).toBe("airDash");
  });

  it("reports each Move as it starts", () => {
    const run = startRun(level, { tuning: moveTuning });

    run.step(0.1, { steer: 0, move: "jump" });
    expect(run.events).toEqual([{ type: "moveStarted", move: "jump" }]);

    run.step(0.1, none);
    expect(run.events).toEqual([]);
  });
});
