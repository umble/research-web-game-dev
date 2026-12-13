import type { Level, ObstacleKind, PowerUpKind } from "./level";
import { coinBox, resolveCoins, type Coin } from "./coins";
import { defaultMoves, type Move, type MoveName } from "./moves";
import { overlaps, resolveObstacles, type Obstacle, type TrackBox } from "./obstacles";
import { powerUpBox, resolvePowerUps, type PowerUp } from "./powerUps";
import { createTrack, type Track, type TrackPosition } from "./track";
import { defaultTuning, type Tuning } from "./tuning";

/** What the player asks the Runner to do during one step. */
export interface RunInput {
  /** Sideways steering, from -1 (full left) to 1 (full right). */
  steer: number;
  /** Ask the Runner to start a Move. A request is used once, by the next simulation tick. */
  move?: MoveName;
}

export type RunStatus = "running" | "failed" | "finished";

/** The Runner's position is a Track position, so it can be passed straight to `track.toWorld`. */
export interface RunState extends TrackPosition {
  status: RunStatus;
  /** The Move the Runner is performing, or null when just running. */
  move: MoveName | null;
  /** Height of the Runner's body (its collision box), in metres. Lower while sliding. */
  bodyHeight: number;
  /** How much damage the Runner can still take this Run; the Run fails at 0. */
  health: number;
  /** Seconds of invulnerability left after a Hit; 0 when the Runner can be hit. */
  invulnerableFor: number;
  /** How far through the Level the Runner is, from 0 at the start to 1 at the Finish Line. */
  progress: number;
  /** Coins collected this Run. */
  coinsCollected: number;
  /** Whether a Shield is waiting to absorb the next Hit. */
  shielded: boolean;
  /** Seconds of Magnet left; 0 when no Magnet is active. */
  magnetFor: number;
  /** Seconds of Boost left; 0 when no Boost is active. */
  boostFor: number;
}

/** How the Runner left the Track: over an open Edge, or into a Gap. */
export type FallCause = "edge" | "gap";

/** Something that happened during a step, for presentation to react to (sounds, effects). */
export type RunEvent =
  | { type: "moveStarted"; move: MoveName }
  | { type: "hit"; obstacle: ObstacleKind }
  | { type: "fall"; cause: FallCause }
  | { type: "respawn" }
  | { type: "coinCollected"; coinIndex: number }
  | { type: "powerUpCollected"; kind: PowerUpKind; powerUpIndex: number }
  /** A Shield took a Hit instead of the Runner; no Health was lost. */
  | { type: "shieldAbsorbed"; obstacle: ObstacleKind }
  /** A Boosted Runner went through an Obstacle without a Hit. `obstacleIndex` is an index into `Run.obstacles`. */
  | { type: "smashed"; obstacle: ObstacleKind; obstacleIndex: number }
  | { type: "failed" }
  | { type: "finished"; result: RunResult };

/** How a finished Run went, and the Stars it earned. */
export interface RunResult {
  coinsCollected: number;
  coinsTotal: number;
  /** Health lost to Hits and Falls; a Hit a Shield absorbs is not a loss. */
  healthLost: number;
  /** 0–3: one for finishing, one for enough Coins, one for losing no Health. */
  stars: number;
}

export interface Run {
  readonly state: Readonly<RunState>;
  /** The Level's Track, for converting Track positions to world positions. */
  readonly track: Track;
  /** Distance along the Track of the Finish Line, in metres. */
  readonly finishLine: number;
  /** Every Coin on the Track, in order along it; `collected` shows which are gone. A `coinCollected` event's `coinIndex` is an index into this. */
  readonly coins: readonly Readonly<Coin>[];
  /** Every Obstacle on the Track, in order along it; `smashed` shows which a Boost has gone through. */
  readonly obstacles: readonly Readonly<Obstacle>[];
  /** Every Power-up on the Track, in order along it; `collected` shows which are gone. */
  readonly powerUps: readonly Readonly<PowerUp>[];
  /** What happened during the latest `step`, in order. */
  readonly events: readonly RunEvent[];
  /** Advance the Run by `dt` seconds of real time. */
  step(dt: number, input: RunInput): void;
  /** A separate copy of this Run from this moment on, for trying out inputs; stepping either leaves the other alone. */
  fork(): Run;
}

/** Allowance for floating-point error when comparing times, in seconds. */
const TIME_EPSILON = 1e-9;
/** Allowance for floating-point error in a share of a count. */
const SHARE_EPSILON = 1e-9;

export interface RunOptions {
  /** Overrides for the default tuning numbers. */
  tuning?: Partial<Tuning>;
  /** The Moves the Runner can perform. Defaults to the standard set. */
  moves?: readonly Move[];
}

export function startRun(level: Level, options: RunOptions = {}): Run {
  const tuning: Tuning = { ...defaultTuning, ...options.tuning };
  const track = createTrack(level.track);
  const setup: RunSetup = {
    level,
    tuning,
    track,
    finishLine: level.finishLine ?? track.length,
    moves: new Map((options.moves ?? defaultMoves).map((move) => [move.name, move])),
  };
  return runFrom(setup, {
    state: { distance: 0, offset: 0, height: 0, status: "running", move: null,
      bodyHeight: tuning.runnerHeight,
      health: tuning.startingHealth,
      invulnerableFor: 0,
      progress: 0,
      coinsCollected: 0,
      shielded: false,
      magnetFor: 0,
      boostFor: 0,
    },
    coins: resolveCoins(level.patterns ?? [], tuning),
    powerUps: resolvePowerUps(level.patterns ?? [], tuning),
    obstacles: resolveObstacles(level.patterns ?? [], track.width, tuning),
    healthLost: 0,
    activeMove: null,
    requestedMove: null,
    accumulator: 0,
    steer: 0,
    leftTrackAt: null,
  });
}

/** What a Run is made from and never changes: shared by a Run and its forks. */
interface RunSetup {
  readonly level: Level;
  readonly tuning: Tuning;
  readonly track: Track;
  readonly finishLine: number;
  readonly moves: ReadonlyMap<MoveName, Move>;
}

/** Everything about a Run that changes as it goes: what a fork copies. */
interface RunMemory {
  state: RunState;
  /** Coins change as they are collected, and move while a Magnet pulls them. */
  coins: Coin[];
  powerUps: PowerUp[];
  /** Obstacles change when a Boost smashes them. */
  obstacles: Obstacle[];
  healthLost: number;
  activeMove: { move: Move; elapsed: number } | null;
  requestedMove: MoveName | null;
  accumulator: number;
  steer: number;
  /** Where the Runner's centre went past an Edge, while it is still past it; null when over the Track. */
  leftTrackAt: number | null;
}

function copyMemory(memory: RunMemory): RunMemory {
  return {
    ...memory,
    state: { ...memory.state },
    coins: memory.coins.map((coin) => ({ ...coin })),
    powerUps: memory.powerUps.map((powerUp) => ({ ...powerUp })),
    obstacles: memory.obstacles.map((obstacle) => ({ ...obstacle })),
    activeMove: memory.activeMove && { ...memory.activeMove },
  };
}

function runFrom(setup: RunSetup, memory: RunMemory): Run {
  const { level, tuning, track, finishLine, moves } = setup;
  // These objects are this Run's own (a fork copies them), so holding them here is safe.
  const { state, coins, powerUps, obstacles } = memory;
  const events: RunEvent[] = [];
  const solidObstacles = obstacles.filter((obstacle) => obstacle.kind !== "gap");
  const gaps = obstacles.filter((obstacle) => obstacle.kind === "gap");
  const halfWidth = track.width / 2;
  /** Furthest the Runner's centre can go beside a Side Wall: its whole body stays on the Track. */
  const wallOffset = Math.max(0, halfWidth - tuning.runnerWidth / 2);

  function tick(dt: number): void {
    if (memory.requestedMove !== null) {
      const move = moves.get(memory.requestedMove);
      if (move && move.canStart(memory.activeMove?.move.name ?? null)) {
        memory.activeMove = { move, elapsed: 0 };
        events.push({ type: "moveStarted", move: move.name });
      }
      memory.requestedMove = null;
    }
    if (memory.activeMove) {
      memory.activeMove.elapsed += dt;
      if (memory.activeMove.elapsed >= memory.activeMove.move.duration(tuning) - TIME_EPSILON) memory.activeMove = null;
    }
    state.move = memory.activeMove?.move.name ?? null;
    state.height = memory.activeMove ? memory.activeMove.move.height(memory.activeMove.elapsed, tuning) : 0;
    state.bodyHeight = memory.activeMove ? memory.activeMove.move.bodyHeight(memory.activeMove.elapsed, tuning) : tuning.runnerHeight;

    const boosted = state.boostFor > 0;
    state.distance += level.speed * (boosted ? tuning.boostSpeedMultiplier : 1) * dt;
    state.offset = clamp(
      state.offset + memory.steer * tuning.sideSpeed * dt,
      track.hasSideWall("left", state.distance) ? -wallOffset : -Infinity,
      track.hasSideWall("right", state.distance) ? wallOffset : Infinity,
    );

    // Remember where the Runner's centre first went past an Edge; it may still be in the air.
    if (Math.abs(state.offset) <= halfWidth) memory.leftTrackAt = null;
    else if (memory.leftTrackAt === null) memory.leftTrackAt = state.distance;

    state.invulnerableFor = Math.max(0, state.invulnerableFor - dt);
    state.magnetFor = Math.max(0, state.magnetFor - dt);
    state.boostFor = Math.max(0, state.boostFor - dt);

    const fall = findFall();
    if (fall) {
      events.push({ type: "fall", cause: fall.cause });
      if (loseHealth()) respawnAt(fall.respawnDistance);
      return;
    }

    collectPowerUps();
    if (state.magnetFor > 0) pullCoins(dt);
    collectCoins();

    updateProgress();
    // The finish is checked before Hits: an Obstacle on the Finish Line cannot cost Health.
    if (state.distance >= finishLine) {
      state.status = "finished";
      events.push({ type: "finished", result: result() });
      return;
    }

    // A Boost (if it was running at the start of this tick) smashes through, even while invulnerable.
    if (boosted) {
      const runner = runnerBox();
      solidObstacles.forEach((obstacle) => {
        if (!obstacle.smashed && overlaps(runner, obstacle)) {
          obstacle.smashed = true;
          events.push({ type: "smashed", obstacle: obstacle.kind, obstacleIndex: obstacles.indexOf(obstacle) });
        }
      });
      return;
    }

    const hitObstacle =
      state.invulnerableFor === 0 ? solidObstacles.find((obstacle) => !obstacle.smashed && overlaps(runnerBox(), obstacle)) : undefined;
    if (hitObstacle) {
      if (state.shielded) {
        state.shielded = false;
        events.push({ type: "shieldAbsorbed", obstacle: hitObstacle.kind });
        state.invulnerableFor = tuning.invulnerabilityDuration;
      } else {
        events.push({ type: "hit", obstacle: hitObstacle.kind });
        if (loseHealth()) state.invulnerableFor = tuning.invulnerabilityDuration;
      }
    }
  }

  function collectPowerUps(): void {
    const runner = runnerBox();
    powerUps.forEach((powerUp, index) => {
      if (powerUp.collected || !overlaps(runner, powerUpBox(powerUp, tuning))) return;
      powerUp.collected = true;
      events.push({ type: "powerUpCollected", kind: powerUp.kind, powerUpIndex: index });
      switch (powerUp.kind) {
        case "shield":
          state.shielded = true;
          break;
        case "heal":
          state.health = Math.min(tuning.startingHealth, state.health + 1);
          break;
        case "magnet":
          state.magnetFor = tuning.magnetDuration;
          break;
        case "boost":
          state.boostFor = tuning.boostDuration;
          break;
      }
    });
  }

  /** Move every uncollected Coin within the Magnet's reach straight towards the Runner's centre. */
  function pullCoins(dt: number): void {
    const centreHeight = state.height + state.bodyHeight / 2;
    const step = tuning.magnetPullSpeed * dt;
    for (const coin of coins) {
      if (coin.collected) continue;
      const dd = state.distance - coin.distance;
      const doff = state.offset - coin.offset;
      const dh = centreHeight - coin.height;
      const gap = Math.hypot(dd, doff, dh);
      if (gap > tuning.magnetRadius || gap === 0) continue;
      const share = Math.min(1, step / gap);
      coin.distance += dd * share;
      coin.offset += doff * share;
      coin.height += dh * share;
    }
  }

  function updateProgress(): void {
    state.progress = Math.min(1, state.distance / finishLine);
  }

  function result(): RunResult {
    // Allow for rounding in the share, so exactly 80% of the Coins always counts.
    const coinsNeeded = Math.ceil(tuning.coinStarShare * coins.length - SHARE_EPSILON);
    const enoughCoins = state.coinsCollected >= coinsNeeded;
    const stars = 1 + (enoughCoins ? 1 : 0) + (memory.healthLost === 0 ? 1 : 0);
    return { coinsCollected: state.coinsCollected, coinsTotal: coins.length, healthLost: memory.healthLost, stars };
  }

  function collectCoins(): void {
    const runner = runnerBox();
    coins.forEach((coin, index) => {
      if (!coin.collected && overlaps(runner, coinBox(coin, tuning))) {
        coin.collected = true;
        state.coinsCollected += 1;
        events.push({ type: "coinCollected", coinIndex: index });
      }
    });
  }

  /** Take 1 Health; fail the Run at 0. Returns whether the Runner is still going. */
  function loseHealth(): boolean {
    state.health -= 1;
    memory.healthLost += 1;
    if (state.health > 0) return true;
    state.status = "failed";
    events.push({ type: "failed" });
    return false;
  }

  /** A Fall happens when the Runner is on the ground past an open Edge or over a Gap. Falls are never prevented. */
  function findFall(): { cause: FallCause; respawnDistance: number } | null {
    if (state.height > 0) return null;
    if (memory.leftTrackAt !== null) {
      return { cause: "edge", respawnDistance: memory.leftTrackAt - level.speed * tuning.edgeRespawnBackTime };
    }
    const gap = gaps.find((g) => g.distance <= state.distance && state.distance < g.distance + g.depth);
    if (gap) return { cause: "gap", respawnDistance: gap.distance - level.speed * tuning.gapRespawnLeadTime };
    return null;
  }

  /** Put the Runner back on the Track, centred and invulnerable, clear of any Obstacle or Gap. */
  function respawnAt(distance: number): void {
    state.distance = clearRespawnDistance(distance);
    state.offset = 0;
    memory.leftTrackAt = null;
    state.height = 0;
    memory.activeMove = null;
    state.move = null;
    state.bodyHeight = tuning.runnerHeight;
    state.invulnerableFor = tuning.invulnerabilityDuration;
    updateProgress();
    events.push({ type: "respawn" });
  }

  /** Move a Respawn point back until a centred Runner there is clear of every Obstacle and Gap. */
  function clearRespawnDistance(distance: number): number {
    const half = tuning.runnerWidth / 2;
    let point = Math.max(0, distance);
    for (let moved = true; moved; ) {
      moved = false;
      for (const obstacle of obstacles) {
        const blocksCentre = obstacle.left < half && -half < obstacle.right;
        const start = obstacle.distance - tuning.respawnClearance - half;
        const end = obstacle.distance + obstacle.depth + half;
        if (blocksCentre && start < point && point < end) {
          point = Math.max(0, start);
          moved = true;
        }
      }
    }
    return point;
  }

  function runnerBox(): TrackBox {
    const half = tuning.runnerWidth / 2;
    return {
      distance: state.distance - half,
      depth: tuning.runnerWidth,
      left: state.offset - half,
      right: state.offset + half,
      bottom: state.height,
      top: state.height + state.bodyHeight,
    };
  }

  return {
    state,
    coins,
    obstacles,
    powerUps,
    track,
    finishLine,
    events,
    fork() {
      return runFrom(setup, copyMemory(memory));
    },
    step(dt, input) {
      events.length = 0;
      memory.steer = clamp(input.steer, -1, 1);
      if (input.move !== undefined) memory.requestedMove = input.move;
      memory.accumulator += dt;
      while (state.status === "running" && memory.accumulator >= tuning.fixedDt - TIME_EPSILON) {
        tick(tuning.fixedDt);
        memory.accumulator -= tuning.fixedDt;
      }
    },
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
