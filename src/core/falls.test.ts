import { describe, expect, it } from "vitest";
import { startRun, type RunEvent } from "./run";
import type { Level, ObstacleSpec, SideWall } from "./level";

/** A straight 1 km Level at 10 m/s, 6 m wide. */
function level(options: { sideWalls?: SideWall[]; obstacles?: ObstacleSpec[] } = {}): Level {
  return {
    id: "test-falls",
    speed: 10,
    track: {
      points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1000 }],
      width: 6,
      sideWalls: options.sideWalls ?? [],
    },
    patterns: options.obstacles ? [{ at: 0, pattern: { id: "test-pattern", obstacles: options.obstacles } }] : [],
  };
}

const noInput = { steer: 0 };
const tuning = { sideSpeed: 4, runnerWidth: 1, edgeRespawnBackTime: 2, gapRespawnLeadTime: 1.5, invulnerabilityDuration: 1.5 };

/** Step in small frames until an event of that type, returning the events seen and the distance just before it. */
function stepUntil(run: ReturnType<typeof startRun>, type: RunEvent["type"], input = noInput) {
  const events: RunEvent[] = [];
  let distanceBefore = run.state.distance;
  for (let i = 0; i < 2000; i++) {
    distanceBefore = run.state.distance;
    run.step(1 / 120, input);
    events.push(...run.events);
    if (run.events.some((e) => e.type === type)) return { events, distanceBefore };
  }
  throw new Error(`no ${type} event`);
}

/** Step in small frames, collecting every event. */
function runFor(run: ReturnType<typeof startRun>, seconds: number, input = noInput): RunEvent[] {
  const events: RunEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += 0.05) {
    run.step(0.05, input);
    events.push(...run.events);
  }
  return events;
}

describe("Edges, Side Walls and Falls", () => {
  it("a Side Wall keeps the whole Runner on the Track", () => {
    // Track width 6, Runner width 1: the Runner's centre stops at ±2.5.
    const run = startRun(level({ sideWalls: [{ side: "both", from: 0, to: 1000 }] }), { tuning });

    runFor(run, 3, { steer: 1 });
    expect(run.state.offset).toBeCloseTo(2.5);

    runFor(run, 3, { steer: -1 });
    expect(run.state.offset).toBeCloseTo(-2.5);
    expect(run.state.health).toBe(3);
  });

  it("steering over an open Edge is a Fall: 1 Health lost, then a Respawn about 2 s back, centred and invulnerable", () => {
    const run = startRun(level(), { tuning });

    run.step(5, noInput); // reach 50 m
    const { events, distanceBefore } = stepUntil(run, "respawn", { steer: 1 }); // centre passes the Edge at 3 m after 0.75 s

    expect(events.map((e) => e.type)).toEqual(["fall", "respawn"]);
    expect(events[0]).toEqual({ type: "fall", cause: "edge" });
    expect(distanceBefore).toBeCloseTo(57.5, 0);
    expect(run.state.distance).toBeCloseTo(distanceBefore - 20, 0); // 2 s at 10 m/s
    expect(run.state.health).toBe(2);
    expect(run.state.offset).toBe(0);
    expect(run.state.invulnerableFor).toBeCloseTo(1.5, 1);
  });

  it("walls each side separately: a left wall stops the Runner, an open right Edge does not", () => {
    const leftWallOnly = level({ sideWalls: [{ side: "left", from: 0, to: 1000 }] });

    const steeredLeft = startRun(leftWallOnly, { tuning });
    expect(runFor(steeredLeft, 3, { steer: -1 }).map((e) => e.type)).toEqual([]);
    expect(steeredLeft.state.offset).toBeCloseTo(-2.5);

    const steeredRight = startRun(leftWallOnly, { tuning });
    expect(runFor(steeredRight, 1, { steer: 1 })).toContainEqual({ type: "fall", cause: "edge" });
  });

  it("walls only cover their stretch: past its end the Edge is open", () => {
    const run = startRun(level({ sideWalls: [{ side: "both", from: 0, to: 30 }] }), { tuning });

    run.step(2, { steer: 1 }); // pressed against the right wall at 20 m
    expect(run.state.health).toBe(3);

    const { events, distanceBefore } = stepUntil(run, "fall", { steer: 1 });
    expect(events).toContainEqual({ type: "fall", cause: "edge" });
    expect(distanceBefore).toBeGreaterThan(30);
  });

  it("running onto a Gap is a Fall, with a Respawn far enough before the Gap to get ready", () => {
    const run = startRun(level({ sideWalls: [{ side: "both", from: 0, to: 1000 }], obstacles: [{ kind: "gap", at: 40, length: 3 }] }), {
      tuning,
    });

    const { events } = stepUntil(run, "respawn");

    expect(events).toEqual([{ type: "fall", cause: "gap" }, { type: "respawn" }]);
    expect(run.state.distance).toBeCloseTo(25); // 1.5 s at 10 m/s before the Gap at 40 m
    expect(run.state.health).toBe(2);
    expect(run.state.invulnerableFor).toBeCloseTo(1.5, 1);
  });

  it("jumping across a Gap is safe", () => {
    const run = startRun(level({ sideWalls: [{ side: "both", from: 0, to: 1000 }], obstacles: [{ kind: "gap", at: 40, length: 3 }] }), {
      tuning,
    });

    run.step(3.7, noInput);
    run.step(1 / 120, { steer: 0, move: "jump" });
    const events = [...run.events, ...runFor(run, 2)];

    expect(events.map((e) => e.type)).toEqual(["moveStarted"]);
    expect(run.state.health).toBe(3);
  });

  it("moves a Respawn point back so the Runner does not land inside an Obstacle", () => {
    // The Edge Fall near 57.5 m would Respawn at 37.5 m, right on the Barrier at 37 m.
    const run = startRun(level({ obstacles: [{ kind: "barrier", at: 37 }] }), { tuning });
    run.step(3.4, noInput);
    run.step(1.6, { steer: 0, move: "jump" }); // over the Barrier, reaching 50 m

    stepUntil(run, "respawn", { steer: 1 });

    expect(run.state.health).toBe(2);
    expect(run.state.distance).toBeCloseTo(34.5); // 2 m clear of the Barrier, allowing for the Runner's half-width
  });

  it("a Fall on the last Health fails the Run, with no Respawn", () => {
    const run = startRun(level(), { tuning: { ...tuning, startingHealth: 1 } });

    const events = runFor(run, 2, { steer: 1 });

    expect(events.map((e) => e.type)).toEqual(["fall", "failed"]);
    expect(run.state.status).toBe("failed");
  });

  it("only falls on the ground: jumping past an open Edge and steering back before landing is safe", () => {
    const run = startRun(level(), { tuning: { ...tuning, sideSpeed: 8 } });
    run.step(0.3, { steer: 1 }); // centre at 2.4 m; the Edge is at 3 m
    run.step(1 / 120, { steer: 1, move: "jump" });
    run.step(0.2, { steer: 1 }); // airborne, centre past the Edge
    expect(run.state.offset).toBeGreaterThan(3);

    const events = [...runFor(run, 0.45, { steer: -1 }), ...runFor(run, 0.5)]; // back over the Track before landing

    expect(events.map((e) => e.type)).toEqual([]);
    expect(run.state.health).toBe(3);
  });

  it("a Fall is never prevented: falling while invulnerable still costs Health", () => {
    const run = startRun(level({ obstacles: [{ kind: "block", at: 20, offset: 0, width: 2 }] }), { tuning });
    stepUntil(run, "hit");
    expect(run.state.invulnerableFor).toBeGreaterThan(1);

    const { events } = stepUntil(run, "fall", { steer: 1 });

    expect(events).toContainEqual({ type: "fall", cause: "edge" });
    expect(run.state.health).toBe(1);
  });

  it("moves a Gap Respawn point back too, so the Runner does not land inside an Obstacle", () => {
    // The Gap at 40 m would Respawn at 25 m, right on the Barrier at 24.8 m.
    const run = startRun(
      level({ sideWalls: [{ side: "both", from: 0, to: 1000 }], obstacles: [{ kind: "barrier", at: 24.8 }, { kind: "gap", at: 40, length: 3 }] }),
      { tuning },
    );
    run.step(2.1, noInput);
    run.step(1 / 120, { steer: 0, move: "jump" }); // over the Barrier

    stepUntil(run, "respawn");

    expect(run.state.distance).toBeCloseTo(22.3); // 2 m clear of the Barrier, allowing for the Runner's half-width
  });

  it("measures an Edge Respawn from where the Runner left the Track, not where it landed", () => {
    const run = startRun(level(), { tuning: { ...tuning, sideSpeed: 8 } });
    run.step(5, noInput);
    run.step(0.3, { steer: 1 }); // 53 m, centre at 2.4 m
    run.step(1 / 120, { steer: 1, move: "jump" });
    const { events, distanceBefore } = stepUntil(run, "respawn", { steer: 1 }); // leaves the Track mid-air, lands later

    expect(events).toContainEqual({ type: "fall", cause: "edge" });
    expect(distanceBefore).toBeGreaterThan(58); // landed well past the point it crossed the Edge, near 53.8 m
    expect(run.state.distance).toBeCloseTo(53.8 - 20, 0);
  });
});
