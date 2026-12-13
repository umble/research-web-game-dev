import { describe, expect, it } from "vitest";
import type { Level, ObstaclePattern, ObstacleSpec } from "../core/level";
import { startRun, type RunEvent } from "../core/run";
import { findWayThrough, patternLevel, type TimedInput } from "./findWayThrough";

/** Play `inputs` back on a fresh Run of `level`: how it ended, and every Hit and Fall on the way. */
function playBack(level: Level, inputs: readonly TimedInput[]): { status: string; healthLost: RunEvent[] } {
  const run = startRun(level);
  const healthLost: RunEvent[] = [];
  for (const { input, duration } of inputs) {
    run.step(duration, input);
    healthLost.push(...run.events.filter((e) => e.type === "hit" || e.type === "fall"));
  }
  return { status: run.state.status, healthLost };
}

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
    expect(findWayThrough(patternLevel(passable, { speed: 12, width: 6 })).passed).toBe(true);
  });

  it.each(["boost", "shield", "heal", "magnet"] as const)("does not count on a %s Power-up: the player might miss it", (kind) => {
    const level = patternLevel(
      {
        id: `${kind} before a full-width block`,
        obstacles: [{ kind: "block", at: 10, offset: 0, width: 6 }],
        powerUps: [{ kind, at: 0, offset: 0 }],
      },
      { speed: 12, width: 6 },
    );
    // With a Boost or Shield in the way, running straight on would get through; the checker must not.
    expect(findWayThrough(level)).toMatchObject({ passed: false, reason: "no way through" });
  });

  it.each(["left", "right"] as const)("undoes an early choice of lane when the %s lane is blocked far ahead", (blocked) => {
    // A divider 72 m (6 s) long splits the Track into two lanes; one lane is blocked where it ends.
    const divider = Array.from({ length: 120 }, (_, i): ObstacleSpec => ({ kind: "block", at: i * 0.6, offset: 0, width: 1 }));
    const blocker: ObstacleSpec = { kind: "block", at: 71.4, offset: blocked === "left" ? -1.75 : 1.75, width: 2.5 };

    expect(findWayThrough(patternLevel(pattern("lanes", ...divider, blocker), { speed: 12, width: 6 }))).toMatchObject({ passed: true });
  });

  it.each([
    pattern("full-width block", { kind: "block", at: 0, offset: 0, width: 6 }),
    pattern("barrier under an overhead", { kind: "barrier", at: 0 }, { kind: "overhead", at: 0 }),
    pattern("gap too long to jump", { kind: "gap", at: 0, length: 12 }),
    pattern("opening too narrow", { kind: "block", at: 0, offset: -1.85, width: 3 }, { kind: "block", at: 0, offset: 1.85, width: 3 }),
    pattern("weave too tight to steer", { kind: "block", at: 0, offset: -1.5, width: 3 }, { kind: "block", at: 2, offset: 1.5, width: 3 }),
  ])("reports no way through an impassable pattern: $id", (impassable) => {
    const level = patternLevel(impassable, { speed: 12, width: 6 });
    const result = findWayThrough(level);

    expect(result).toMatchObject({ passed: false, reason: "no way through" });
    if (!result.passed) expect(result.furthest).toBeLessThan(level.finishLine);
  });

  it("gives up at the search limit on a long Level blocked shortly before its Finish Line, and says so", () => {
    const weave = pattern("weave", { kind: "block", at: 0, offset: -1.5, width: 3 }, { kind: "block", at: 12, offset: 1.5, width: 3 });
    const fullWidthBlock = pattern("full-width block", { kind: "block", at: 0, offset: 0, width: 6 });
    const long = patternLevel(pattern("unused"), { speed: 12, width: 6 });
    const level: Level = {
      ...long,
      finishLine: 1000,
      track: { ...long.track, points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1100 }], sideWalls: [{ side: "both", from: 0, to: 1100 }] },
      patterns: [...Array.from({ length: 20 }, (_, i) => ({ at: 40 + i * 45, pattern: weave })), { at: 950, pattern: fullWidthBlock }],
    };

    const result = findWayThrough(level, { maxBranches: 20_000 });

    expect(result).toMatchObject({ passed: false, reason: "search limit reached" });
    if (!result.passed) expect(result.furthest).toBeGreaterThan(940);
  });

  it("returns inputs that really get through when played back without losing Health", () => {
    const level = patternLevel(pattern("weave then barrier", { kind: "block", at: 0, offset: -1.5, width: 3 }, { kind: "block", at: 12, offset: 1.5, width: 3 }, { kind: "barrier", at: 30 }), { speed: 12, width: 6 });
    const result = findWayThrough(level);
    if (!result.passed) throw new Error("expected a way through");

    expect(playBack(level, result.inputs)).toEqual({ status: "finished", healthLost: [] });
  });

  it("finds a way that stays off an open Edge", () => {
    const walled = patternLevel(pattern("block on the left", { kind: "block", at: 0, offset: -1.5, width: 3 }), { speed: 12, width: 6 });
    const unwalled: Level = { ...walled, track: { ...walled.track, sideWalls: [] } };
    const result = findWayThrough(unwalled);
    if (!result.passed) throw new Error("expected a way through");

    expect(playBack(unwalled, result.inputs)).toEqual({ status: "finished", healthLost: [] });
  });
});

describe("a pattern's test Level", () => {
  it("runs up to the pattern, through it, and on past it to the Finish Line", () => {
    const level = patternLevel(pattern("p", { kind: "barrier", at: 0 }, { kind: "gap", at: 20, length: 3 }), { speed: 12, width: 6 });
    const placement = level.patterns?.[0];

    expect(placement?.at).toBeGreaterThanOrEqual(24); // 2 s of run-up at 12 m/s
    expect(level.finishLine).toBeGreaterThanOrEqual(placement!.at + 23 + 24);
    expect(level.track.sideWalls).toEqual([{ side: "both", from: 0, to: expect.any(Number) }]);
  });
});
