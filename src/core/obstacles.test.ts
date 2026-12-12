import { describe, expect, it } from "vitest";
import { startRun } from "./run";
import type { Level, ObstacleSpec } from "./level";

/** A straight Level at 10 m/s with one Obstacle Pattern placed at its start. */
function levelWith(obstacles: ObstacleSpec[]): Level {
  return {
    id: "test-obstacles",
    speed: 10,
    track: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1000 }], width: 6 },
    patterns: [{ at: 0, pattern: { id: "test-pattern", obstacles } }],
  };
}

const noInput = { steer: 0 };

describe("Obstacles and Hits", () => {
  it("running into a Block is a Hit: it costs 1 Health and makes the Runner invulnerable", () => {
    const run = startRun(levelWith([{ kind: "block", at: 20, offset: 0, width: 2 }]));
    expect(run.state.health).toBe(3);

    run.step(2.5, noInput);

    expect(run.state.health).toBe(2);
    expect(run.state.invulnerableFor).toBeGreaterThan(0);
  });

  it("reports a Hit and which kind of Obstacle caused it", () => {
    const run = startRun(levelWith([{ kind: "block", at: 20, offset: 0, width: 2 }]));

    const events = [];
    for (let i = 0; i < 25; i++) {
      run.step(0.1, noInput);
      events.push(...run.events);
    }

    expect(events).toEqual([{ type: "hit", obstacle: "block" }]);
  });

  it("steering around a Block avoids the Hit", () => {
    const run = startRun(levelWith([{ kind: "block", at: 20, offset: 0, width: 2 }]), { tuning: { sideSpeed: 6 } });

    run.step(0.5, { steer: 1 }); // 3 m to the right: clear of the Block's right side at 1 m
    run.step(2.5, noInput);

    expect(run.state.health).toBe(3);
  });

  it("running into a Barrier is a Hit, but jumping over it is not", () => {
    const barrier = levelWith([{ kind: "barrier", at: 20 }]);

    const ranIntoIt = startRun(barrier);
    ranIntoIt.step(3, noInput);
    expect(ranIntoIt.state.health).toBe(2);

    const jumped = startRun(barrier);
    jumped.step(1.7, noInput);
    jumped.step(1.3, { steer: 0, move: "jump" });
    expect(jumped.state.health).toBe(3);
  });

  it("running into an Overhead is a Hit, but sliding under it is not", () => {
    const overhead = levelWith([{ kind: "overhead", at: 20 }]);

    const ranIntoIt = startRun(overhead);
    ranIntoIt.step(3, noInput);
    expect(ranIntoIt.state.health).toBe(2);

    const slid = startRun(overhead);
    slid.step(1.7, noInput);
    slid.step(1.3, { steer: 0, move: "slide" });
    expect(slid.state.health).toBe(3);
  });

  it("jumping cannot clear a Block: it is too tall", () => {
    const run = startRun(levelWith([{ kind: "block", at: 20, offset: 0, width: 2 }]));

    run.step(1.7, noInput);
    run.step(1.3, { steer: 0, move: "jump" });

    expect(run.state.health).toBe(2);
  });

  it("cannot be hit again while invulnerable, but can once it wears off", () => {
    // At 10 m/s: the first Hit is near 20 m and invulnerability lasts 1.5 s, until about 35 m.
    const run = startRun(
      levelWith([
        { kind: "block", at: 20, offset: 0, width: 2 },
        { kind: "block", at: 30, offset: 0, width: 2 },
        { kind: "block", at: 45, offset: 0, width: 2 },
      ]),
    );

    run.step(3.5, noInput);
    expect(run.state.health).toBe(2);

    run.step(1.5, noInput);
    expect(run.state.health).toBe(1);
  });

  it("fails the Run when Health reaches 0, and the Run then stops", () => {
    const run = startRun(
      levelWith([
        { kind: "block", at: 20, offset: 0, width: 2 },
        { kind: "block", at: 40, offset: 0, width: 2 },
        { kind: "block", at: 60, offset: 0, width: 2 },
      ]),
    );

    run.step(7, noInput);

    expect(run.state.health).toBe(0);
    expect(run.state.status).toBe("failed");
    expect(run.events).toContainEqual({ type: "failed" });

    const stoppedAt = run.state.distance;
    run.step(1, noInput);
    expect(run.state.distance).toBe(stoppedAt);
    expect(run.events).toEqual([]);
  });

  it("positions an Obstacle Pattern's Obstacles relative to where the pattern is placed", () => {
    const pattern = { id: "pair", obstacles: [{ kind: "barrier" as const, at: 0 }, { kind: "overhead" as const, at: 15 }] };
    const run = startRun({
      ...levelWith([]),
      patterns: [
        { at: 100, pattern },
        { at: 300, pattern },
      ],
    });

    expect(run.obstacles.map((o) => [o.kind, o.distance])).toEqual([
      ["barrier", 100],
      ["overhead", 115],
      ["barrier", 300],
      ["overhead", 315],
    ]);
  });

  it("the wrong Move does not get past: sliding into a Barrier and jumping into an Overhead are Hits", () => {
    const slidIntoBarrier = startRun(levelWith([{ kind: "barrier", at: 20 }]));
    slidIntoBarrier.step(1.7, noInput);
    slidIntoBarrier.step(1.3, { steer: 0, move: "slide" });
    expect(slidIntoBarrier.state.health).toBe(2);

    const jumpedIntoOverhead = startRun(levelWith([{ kind: "overhead", at: 20 }]));
    jumpedIntoOverhead.step(1.7, noInput);
    jumpedIntoOverhead.step(1.3, { steer: 0, move: "jump" });
    expect(jumpedIntoOverhead.state.health).toBe(2);
  });

  it("full-width Obstacles cannot be steered around", () => {
    const run = startRun(levelWith([{ kind: "barrier", at: 20 }, { kind: "overhead", at: 40 }]), { tuning: { sideSpeed: 6 } });

    run.step(0.5, { steer: 1 }); // as far right as the Track allows
    run.step(1.5, noInput);
    expect(run.state.health).toBe(2);

    run.step(2, noInput);
    expect(run.state.health).toBe(1);
  });
});
