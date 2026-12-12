import type { Level, ObstacleKind } from "./level";
import { defaultMoves, type Move, type MoveName } from "./moves";
import { overlaps, resolveObstacles, type Obstacle, type TrackBox } from "./obstacles";
import { createTrack, type Track, type TrackPosition } from "./track";
import { defaultTuning, type Tuning } from "./tuning";

/** What the player asks the Runner to do during one step. */
export interface RunInput {
  /** Sideways steering, from -1 (full left) to 1 (full right). */
  steer: number;
  /** Ask the Runner to start a Move. A request is used once, by the next simulation tick. */
  move?: MoveName;
}

export type RunStatus = "running" | "failed";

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
}

/** Something that happened during a step, for presentation to react to (sounds, effects). */
export type RunEvent =
  | { type: "moveStarted"; move: MoveName }
  | { type: "hit"; obstacle: ObstacleKind }
  | { type: "failed" };

export interface Run {
  readonly state: Readonly<RunState>;
  /** The Level's Track, for converting Track positions to world positions. */
  readonly track: Track;
  /** Every Obstacle on the Track, in order along it. */
  readonly obstacles: readonly Obstacle[];
  /** What happened during the latest `step`, in order. */
  readonly events: readonly RunEvent[];
  /** Advance the Run by `dt` seconds of real time. */
  step(dt: number, input: RunInput): void;
}

/** Allowance for floating-point error when comparing times, in seconds. */
const TIME_EPSILON = 1e-9;

export interface RunOptions {
  /** Overrides for the default tuning numbers. */
  tuning?: Partial<Tuning>;
  /** The Moves the Runner can perform. Defaults to the standard set. */
  moves?: readonly Move[];
}

export function startRun(level: Level, options: RunOptions = {}): Run {
  const tuning: Tuning = { ...defaultTuning, ...options.tuning };
  const track = createTrack(level.track);
  const state: RunState = { distance: 0, offset: 0, height: 0, status: "running", move: null,
    bodyHeight: tuning.runnerHeight,
    health: tuning.startingHealth,
    invulnerableFor: 0,
  };
  const obstacles = resolveObstacles(level.patterns ?? [], track.width, tuning);
  const moves = new Map((options.moves ?? defaultMoves).map((move) => [move.name, move]));
  let activeMove: { move: Move; elapsed: number } | null = null;
  let requestedMove: MoveName | null = null;
  const events: RunEvent[] = [];
  let accumulator = 0;
  let steer = 0;
  const maxOffset = Math.max(0, (track.width - tuning.runnerWidth) / 2);

  function tick(dt: number): void {
    if (requestedMove !== null) {
      const move = moves.get(requestedMove);
      if (move && move.canStart(activeMove?.move.name ?? null)) {
        activeMove = { move, elapsed: 0 };
        events.push({ type: "moveStarted", move: move.name });
      }
      requestedMove = null;
    }
    if (activeMove) {
      activeMove.elapsed += dt;
      if (activeMove.elapsed >= activeMove.move.duration(tuning) - TIME_EPSILON) activeMove = null;
    }
    state.move = activeMove?.move.name ?? null;
    state.height = activeMove ? activeMove.move.height(activeMove.elapsed, tuning) : 0;
    state.bodyHeight = activeMove ? activeMove.move.bodyHeight(activeMove.elapsed, tuning) : tuning.runnerHeight;

    state.distance += level.speed * dt;
    state.offset = clamp(state.offset + steer * tuning.sideSpeed * dt, -maxOffset, maxOffset);

    state.invulnerableFor = Math.max(0, state.invulnerableFor - dt);
    const hitObstacle = state.invulnerableFor === 0 ? obstacles.find((obstacle) => overlaps(runnerBox(), obstacle)) : undefined;
    if (hitObstacle) {
      state.health -= 1;
      state.invulnerableFor = tuning.invulnerabilityDuration;
      events.push({ type: "hit", obstacle: hitObstacle.kind });
      if (state.health <= 0) {
        state.status = "failed";
        events.push({ type: "failed" });
      }
    }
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
    obstacles,
    track,
    events,
    step(dt, input) {
      events.length = 0;
      steer = clamp(input.steer, -1, 1);
      if (input.move !== undefined) requestedMove = input.move;
      accumulator += dt;
      while (state.status === "running" && accumulator >= tuning.fixedDt - TIME_EPSILON) {
        tick(tuning.fixedDt);
        accumulator -= tuning.fixedDt;
      }
    },
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
