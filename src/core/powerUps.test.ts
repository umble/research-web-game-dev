import { describe, expect, it } from "vitest";
import { startRun, type Run, type RunEvent } from "./run";
import type { CoinSpec, Level, ObstacleSpec, PowerUpSpec } from "./level";

/** A straight, walled Level at 10 m/s with its Finish Line at 200 m. */
function level(options: { obstacles?: ObstacleSpec[]; coins?: CoinSpec[]; powerUps?: PowerUpSpec[] } = {}): Level {
  return {
    id: "test-power-ups",
    speed: 10,
    finishLine: 200,
    track: {
      points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1000 }],
      width: 6,
      sideWalls: [{ side: "both", from: 0, to: 1000 }],
    },
    patterns: [
      { at: 0, pattern: { id: "test", obstacles: options.obstacles ?? [], coins: options.coins ?? [], powerUps: options.powerUps ?? [] } },
    ],
  };
}

const noInput = { steer: 0 };

function runFor(run: Run, seconds: number, input: { steer: number } = noInput): RunEvent[] {
  const events: RunEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += 0.05) {
    run.step(0.05, input);
    events.push(...run.events);
  }
  return events;
}

/** Run until the Runner has passed `distance` metres. */
function runTo(run: Run, distance: number): RunEvent[] {
  const events: RunEvent[] = [];
  while (run.state.status === "running" && run.state.distance < distance) {
    run.step(0.05, noInput);
    events.push(...run.events);
  }
  return events;
}

/** Run until the first Fall. */
function runToFall(run: Run): RunEvent[] {
  const events: RunEvent[] = [];
  while (run.state.status === "running" && !events.some((e) => e.type === "fall")) {
    run.step(0.05, noInput);
    events.push(...run.events);
  }
  return events;
}

const types = (events: RunEvent[]) => events.map((e) => e.type);

describe("Power-up pickup", () => {
  it("collects a Power-up on contact and reports its kind", () => {
    const run = startRun(level({ powerUps: [{ kind: "magnet", at: 10, offset: 0 }] }));

    const events = runTo(run, 15);

    expect(events).toContainEqual({ type: "powerUpCollected", kind: "magnet", powerUpIndex: 0 });
    expect(run.powerUps[0]!.collected).toBe(true);
  });

  it("misses a Power-up the Runner steers away from", () => {
    const run = startRun(level({ powerUps: [{ kind: "shield", at: 20, offset: 0 }] }));

    runFor(run, 0.5, { steer: 1 });
    runTo(run, 25);

    expect(run.powerUps[0]!.collected).toBe(false);
    expect(run.state.shielded).toBe(false);
  });
});

describe("Shield", () => {
  it("absorbs exactly one Hit without losing Health, then the next Hit counts", () => {
    const run = startRun(
      level({
        powerUps: [{ kind: "shield", at: 10, offset: 0 }],
        obstacles: [{ kind: "block", at: 30, offset: 0, width: 2 }, { kind: "block", at: 60, offset: 0, width: 2 }],
      }),
    );

    runTo(run, 15);
    expect(run.state.shielded).toBe(true);

    const first = runTo(run, 40);
    expect(types(first)).toContain("shieldAbsorbed");
    expect(types(first)).not.toContain("hit");
    expect(run.state.health).toBe(3);
    expect(run.state.shielded).toBe(false);

    const second = runTo(run, 70);
    expect(types(second)).toContain("hit");
    expect(run.state.health).toBe(2);
  });

  it("does not prevent a Fall", () => {
    const run = startRun(level({ powerUps: [{ kind: "shield", at: 10, offset: 0 }], obstacles: [{ kind: "gap", at: 30, length: 3 }] }));

    runTo(run, 15);
    expect(run.state.shielded).toBe(true);
    runToFall(run);

    expect(run.state.health).toBe(2);
    expect(run.state.shielded).toBe(true);
  });

  it("keeps the no-damage Star when a Shield absorbed the only Hit", () => {
    const run = startRun(level({ powerUps: [{ kind: "shield", at: 10, offset: 0 }], obstacles: [{ kind: "barrier", at: 30 }] }));

    const events = runTo(run, 250);
    const finished = events.find((e) => e.type === "finished");

    expect(finished).toMatchObject({ result: { healthLost: 0, stars: 3 } });
  });
});

describe("Heal", () => {
  it("restores 1 Health", () => {
    const run = startRun(level({ obstacles: [{ kind: "barrier", at: 10 }], powerUps: [{ kind: "heal", at: 40, offset: 0 }] }));

    runTo(run, 20);
    expect(run.state.health).toBe(2);

    runTo(run, 45);
    expect(run.state.health).toBe(3);
  });

  it("does not go above the maximum Health", () => {
    const run = startRun(level({ powerUps: [{ kind: "heal", at: 10, offset: 0 }] }));

    runTo(run, 15);

    expect(run.state.health).toBe(3);
    expect(run.powerUps[0]!.collected).toBe(true);
  });
});

describe("Magnet", () => {
  it("pulls in a nearby Coin the Runner would otherwise miss", () => {
    const run = startRun(level({ powerUps: [{ kind: "magnet", at: 10, offset: 0 }], coins: [{ at: 30, offset: 2.5 }] }));

    const events = runTo(run, 35);

    expect(events).toContainEqual({ type: "coinCollected", coinIndex: 0 });
  });

  it("does not pull Coins without a Magnet", () => {
    const run = startRun(level({ coins: [{ at: 30, offset: 2.5 }] }));

    runTo(run, 35);

    expect(run.state.coinsCollected).toBe(0);
  });

  it("leaves Coins beyond its reach where they are", () => {
    const run = startRun(level({ powerUps: [{ kind: "magnet", at: 10, offset: 0 }], coins: [{ at: 150, offset: 2.5 }] }), {
      tuning: { magnetDuration: 2, magnetRadius: 5 },
    });

    runTo(run, 15);
    expect(run.coins[0]!.distance).toBe(150);
    runTo(run, 160);

    expect(run.state.magnetFor).toBe(0);
    expect(run.state.coinsCollected).toBe(0);
    expect(run.coins[0]).toMatchObject({ distance: 150, offset: 2.5 });
  });

  it("wears off after its duration", () => {
    const run = startRun(level({ powerUps: [{ kind: "magnet", at: 10, offset: 0 }] }), { tuning: { magnetDuration: 3 } });

    runTo(run, 11);
    expect(run.state.magnetFor).toBeGreaterThan(2.8);

    runFor(run, 3.1);
    expect(run.state.magnetFor).toBe(0);
  });
});

describe("Boost", () => {
  it("raises the Runner's speed while it lasts", () => {
    const run = startRun(level({ powerUps: [{ kind: "boost", at: 10, offset: 0 }] }), {
      tuning: { boostDuration: 2, boostSpeedMultiplier: 1.5 },
    });
    runTo(run, 11);

    const before = run.state.distance;
    runFor(run, 1);
    expect(run.state.distance - before).toBeCloseTo(15, 0);

    runFor(run, 1.5);
    const after = run.state.distance;
    runFor(run, 1);
    expect(run.state.distance - after).toBeCloseTo(10, 5);
  });

  it("smashes through Barriers, Overheads and Blocks without a Hit", () => {
    const run = startRun(
      level({
        powerUps: [{ kind: "boost", at: 10, offset: 0 }],
        obstacles: [{ kind: "barrier", at: 20 }, { kind: "overhead", at: 30 }, { kind: "block", at: 40, offset: 0, width: 2 }],
      }),
    );

    const events = runTo(run, 50);

    expect(types(events)).not.toContain("hit");
    expect(events.filter((e) => e.type === "smashed").map((e) => (e as { obstacle: string }).obstacle)).toEqual([
      "barrier",
      "overhead",
      "block",
    ]);
    expect(run.obstacles.every((o) => o.smashed)).toBe(true);
    expect(run.state.health).toBe(3);
  });

  it("does not prevent a Fall", () => {
    const run = startRun(level({ powerUps: [{ kind: "boost", at: 10, offset: 0 }], obstacles: [{ kind: "gap", at: 30, length: 3 }] }));

    runTo(run, 15);
    expect(run.state.boostFor).toBeGreaterThan(0);
    runToFall(run);

    expect(run.state.health).toBe(2);
  });
});

describe("Several Power-ups", () => {
  it("run at once", () => {
    const run = startRun(
      level({
        powerUps: [
          { kind: "magnet", at: 10, offset: 0 },
          { kind: "boost", at: 12, offset: 0 },
          { kind: "shield", at: 14, offset: 0 },
        ],
      }),
    );

    runTo(run, 16);

    expect(run.state.magnetFor).toBeGreaterThan(0);
    expect(run.state.boostFor).toBeGreaterThan(0);
    expect(run.state.shielded).toBe(true);
  });

  it("picking up an active one resets its timer", () => {
    const run = startRun(
      level({ powerUps: [{ kind: "magnet", at: 10, offset: 0 }, { kind: "magnet", at: 30, offset: 0 }] }),
      { tuning: { magnetDuration: 8 } },
    );

    runTo(run, 28);
    expect(run.state.magnetFor).toBeLessThan(6.5);

    runTo(run, 31);
    expect(run.state.magnetFor).toBeGreaterThan(7.5);
  });
});
