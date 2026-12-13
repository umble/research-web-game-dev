import { describe, expect, it } from "vitest";
import type { Level, ObstaclePattern, ObstacleSpec } from "../core/level";
import { startRun, type RunEvent } from "../core/run";
import { findWayThrough, patternLevel } from "./findWayThrough";

const pattern = (id: string, ...obstacles: ObstacleSpec[]): ObstaclePattern => ({ id, obstacles });

describe("finding a way through", () => {
  it.each([
    pattern("nothing"),
    pattern("barrier", { kind: "barrier", at: 0 }),
    pattern("overhead", { kind: "overhead", at: 0 }),
    pattern("block on the left", { kind: "block", at: 0, offset: -1.5, width: 3 }),
    pattern("weave", { kind: "block", at: 0, offset: -1.5, width: 3 }, { kind: "block", at: 12, offset: 1.5, width: 3 }),
    pattern("gap", { kind: "gap", at: 0, length: 3 }),
    pattern("barrier then overhead", { kind: "barrier", at: 0 }, { kind: "overhead", at: 12 }),
    pattern("narrow opening", { kind: "block", at: 0, offset: -1.75, width: 2.5 }, { kind: "block", at: 0, offset: 1.75, width: 2.5 }),
  ])("gets through a passable pattern: $id", (passable) => {
    expect(findWayThrough(patternLevel(passable, { speed: 12 })).passed).toBe(true);
  });

  it.each([
    pattern("wall across the Track", { kind: "block", at: 0, offset: 0, width: 6 }),
    pattern("barrier under an overhead", { kind: "barrier", at: 0 }, { kind: "overhead", at: 0 }),
    pattern("gap too long to jump", { kind: "gap", at: 0, length: 12 }),
    pattern("opening too narrow", { kind: "block", at: 0, offset: -1.85, width: 3 }, { kind: "block", at: 0, offset: 1.85, width: 3 }),
    pattern("weave too tight to steer", { kind: "block", at: 0, offset: -1.5, width: 3 }, { kind: "block", at: 2, offset: 1.5, width: 3 }),
  ])("reports failure on an impassable pattern: $id", (impassable) => {
    const result = findWayThrough(patternLevel(impassable, { speed: 12 }));

    expect(result.passed).toBe(false);
    if (!result.passed) expect(result.furthest).toBeLessThan(patternLevel(impassable, { speed: 12 }).finishLine!);
  });

  it("gives up quickly on a long Level that is blocked near its end", () => {
    const weave = pattern("weave", { kind: "block", at: 0, offset: -1.5, width: 3 }, { kind: "block", at: 12, offset: 1.5, width: 3 });
    const wall = pattern("wall", { kind: "block", at: 0, offset: 0, width: 6 });
    const long = patternLevel(pattern("unused"), { speed: 12 });
    const level: Level = {
      ...long,
      finishLine: 1000,
      track: { ...long.track, points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1100 }], sideWalls: [{ side: "both", from: 0, to: 1100 }] },
      patterns: [...Array.from({ length: 20 }, (_, i) => ({ at: 40 + i * 45, pattern: weave })), { at: 950, pattern: wall }],
    };

    const started = performance.now();
    const result = findWayThrough(level);

    expect(result).toMatchObject({ passed: false });
    if (!result.passed) expect(result.furthest).toBeGreaterThan(940);
    expect(performance.now() - started).toBeLessThan(3000);
  });

  it("returns inputs that really get through when played back without losing Health", () => {
    const level = patternLevel(pattern("weave then barrier", { kind: "block", at: 0, offset: -1.5, width: 3 }, { kind: "block", at: 12, offset: 1.5, width: 3 }, { kind: "barrier", at: 30 }), { speed: 12 });
    const result = findWayThrough(level);
    if (!result.passed) throw new Error("expected a way through");

    const run = startRun(level);
    const events: RunEvent[] = [];
    for (const { input, duration } of result.inputs) {
      run.step(duration, input);
      events.push(...run.events);
    }

    expect(run.state.status).toBe("finished");
    expect(events.filter((e) => e.type === "hit" || e.type === "fall")).toEqual([]);
  });

  it("must stay off an open Edge", () => {
    const open: Level = { ...patternLevel(pattern("block on the left", { kind: "block", at: 0, offset: -1.5, width: 3 }), { speed: 12 }) };
    const unwalled: Level = { ...open, track: { ...open.track, sideWalls: [] } };

    expect(findWayThrough(unwalled).passed).toBe(true);
  });
});

describe("a pattern's test Level", () => {
  it("runs up to the pattern, through it, and on past it to the Finish Line", () => {
    const level = patternLevel(pattern("p", { kind: "barrier", at: 0 }, { kind: "gap", at: 20, length: 3 }), { speed: 12 });
    const placement = level.patterns?.[0];

    expect(placement?.at).toBeGreaterThanOrEqual(24); // 2 s of run-up at 12 m/s
    expect(level.finishLine).toBeGreaterThanOrEqual(placement!.at + 23 + 24);
    expect(level.track.sideWalls).toEqual([{ side: "both", from: 0, to: expect.any(Number) }]);
  });
});
