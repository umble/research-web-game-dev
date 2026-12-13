import { describe, expect, it } from "vitest";
import { startRun, type RunEvent } from "./run";
import type { CoinSpec, Level, ObstacleSpec } from "./level";

/** A straight, walled Level at 10 m/s with its Finish Line at 100 m. */
function level(options: { coins?: CoinSpec[]; obstacles?: ObstacleSpec[]; walled?: boolean } = {}): Level {
  return {
    id: "test-finish",
    speed: 10,
    finishLine: 100,
    track: {
      points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1000 }],
      width: 6,
      sideWalls: options.walled === false ? [] : [{ side: "both", from: 0, to: 1000 }],
    },
    patterns: [{ at: 0, pattern: { id: "test-pattern", obstacles: options.obstacles ?? [], coins: options.coins ?? [] } }],
  };
}

const noInput = { steer: 0 };

function runFor(run: ReturnType<typeof startRun>, seconds: number, input = noInput): RunEvent[] {
  const events: RunEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += 0.05) {
    run.step(0.05, input);
    events.push(...run.events);
  }
  return events;
}

describe("Finish Line", () => {
  it("reaching the Finish Line finishes the Run and stops it", () => {
    const run = startRun(level());

    run.step(9.5, noInput);
    expect(run.state.status).toBe("running");
    expect(run.state.progress).toBeCloseTo(0.95);

    const events = runFor(run, 1);
    expect(run.state.status).toBe("finished");
    expect(run.state.progress).toBe(1);
    expect(events.map((e) => e.type)).toEqual(["finished"]);

    const stoppedAt = run.state.distance;
    run.step(1, noInput);
    expect(run.state.distance).toBe(stoppedAt);
  });
});

describe("Coins", () => {
  it("collects a Coin on contact, counts it and reports it", () => {
    const run = startRun(level({ coins: [{ at: 20, offset: 0 }, { at: 30, offset: 0 }] }));

    const events = runFor(run, 3.5);

    expect(events).toEqual([
      { type: "coinCollected", coinIndex: 0 },
      { type: "coinCollected", coinIndex: 1 },
    ]);
    expect(run.state.coinsCollected).toBe(2);
    expect(run.coins.map((c) => c.collected)).toEqual([true, true]);
  });

  it("misses a Coin the Runner steers away from", () => {
    const run = startRun(level({ coins: [{ at: 20, offset: 0 }] }), { tuning: { sideSpeed: 6 } });

    runFor(run, 0.5, { steer: 1 });
    runFor(run, 2.5);

    expect(run.state.coinsCollected).toBe(0);
  });

  it("updates progress on the Respawn itself", () => {
    const run = startRun(level({ walled: false }), { tuning: { sideSpeed: 4 } });
    runFor(run, 2.5);

    for (let i = 0; i < 1000 && !run.events.some((e) => e.type === "respawn"); i++) run.step(1 / 120, { steer: 1 });

    expect(run.events.some((e) => e.type === "respawn")).toBe(true);
    expect(run.state.progress).toBeCloseTo(run.state.distance / 100, 6);
  });

  it("keeps Coins collected before a Fall collected after the Respawn, so they cannot be collected twice", () => {
    const run = startRun(level({ walled: false, coins: [{ at: 20, offset: 0 }] }), { tuning: { sideSpeed: 4 } });
    runFor(run, 2.5); // collects the Coin at 20 m

    const events = runFor(run, 1.5, { steer: 1 }); // off the open Edge near 32 m, Respawn about 2 s back at 12 m
    events.push(...runFor(run, 2));

    expect(events.filter((e) => e.type === "respawn")).toHaveLength(1);
    expect(events.filter((e) => e.type === "coinCollected")).toHaveLength(0);
    expect(run.state.coinsCollected).toBe(1);
  });
});

describe("Stars", () => {
  /** Ten Coins in the middle of the Track at 10 m, 15 m, …, 55 m. */
  const tenCoins: CoinSpec[] = Array.from({ length: 10 }, (_, i) => ({ at: 10 + i * 5, offset: 0 }));

  function finishedResult(run: ReturnType<typeof startRun>, events: RunEvent[]) {
    events.push(...runFor(run, 12));
    const finished = events.find((e) => e.type === "finished");
    if (finished?.type !== "finished") throw new Error("the Run did not finish");
    return finished.result;
  }

  it("earns all 3 Stars for finishing with every Coin and no Health lost", () => {
    const run = startRun(level({ coins: tenCoins }));

    expect(finishedResult(run, [])).toEqual({ coinsCollected: 10, coinsTotal: 10, healthLost: 0, stars: 3 });
  });

  it("counts exactly 80% of the Coins towards the Coin Star", () => {
    const run = startRun(level({ coins: tenCoins }), { tuning: { sideSpeed: 6 } });
    const events = runFor(run, 4.75); // collects the 8 Coins up to 45 m
    events.push(...runFor(run, 0.5, { steer: 1 })); // and steers wide of the last 2

    expect(finishedResult(run, events)).toMatchObject({ coinsCollected: 8, coinsTotal: 10, stars: 3 });
  });

  it("withholds the Coin Star below 80% of the Coins", () => {
    const run = startRun(level({ coins: tenCoins }), { tuning: { sideSpeed: 6 } });
    const events = runFor(run, 4.25); // collects the 7 Coins up to 40 m
    events.push(...runFor(run, 1, { steer: 1 }));

    expect(finishedResult(run, events)).toMatchObject({ coinsCollected: 7, coinsTotal: 10, stars: 2 });
  });

  it("earns the Coin Star on a Level with no Coins", () => {
    const run = startRun(level());

    expect(finishedResult(run, [])).toMatchObject({ coinsTotal: 0, stars: 3 });
  });

  it("earns only the finish Star with too few Coins and Health lost", () => {
    const run = startRun(level({ coins: tenCoins, obstacles: [{ kind: "block", at: 5, offset: 0, width: 6 }] }), { tuning: { sideSpeed: 6 } });
    const events = runFor(run, 0.75);
    events.push(...runFor(run, 0.5, { steer: 1 })); // wide of every Coin from here on

    expect(finishedResult(run, events)).toMatchObject({ coinsCollected: 0, healthLost: 1, stars: 1 });
  });

  it("withholds the no-Health-lost Star after a Fall", () => {
    const run = startRun(level({ walled: false, coins: tenCoins }), { tuning: { sideSpeed: 4 } });
    const events = runFor(run, 6); // collects every Coin
    events.push(...runFor(run, 1.5, { steer: 1 })); // off the open Edge

    expect(finishedResult(run, events)).toMatchObject({ coinsCollected: 10, healthLost: 1, stars: 2 });
  });

  it("withholds the no-Health-lost Star after a Hit", () => {
    const run = startRun(level({ coins: tenCoins, obstacles: [{ kind: "block", at: 70, offset: 0, width: 6 }] }));

    const result = finishedResult(run, []);

    expect(result).toMatchObject({ coinsCollected: 10, healthLost: 1, stars: 2 });
  });
});
