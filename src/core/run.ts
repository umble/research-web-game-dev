import type { Level } from "./level";
import { defaultMoves, type Move, type MoveName } from "./moves";
import { createTrack, type Track, type TrackPosition } from "./track";
import { defaultTuning, type Tuning } from "./tuning";

/** What the player asks the Runner to do during one step. */
export interface RunInput {
  /** Sideways steering, from -1 (full left) to 1 (full right). */
  steer: number;
  /** Ask the Runner to start a Move. A request is used once, by the next simulation tick. */
  move?: MoveName;
}

export type RunStatus = "running";

/** The Runner's position is a Track position, so it can be passed straight to `track.toWorld`. */
export interface RunState extends TrackPosition {
  status: RunStatus;
  /** The Move the Runner is performing, or null when just running. */
  move: MoveName | null;
  /** Height of the Runner's body (its collision box), in metres. Lower while sliding. */
  bodyHeight: number;
}

export interface Run {
  readonly state: Readonly<RunState>;
  /** The Level's Track, for converting Track positions to world positions. */
  readonly track: Track;
  /** Advance the Run by `dt` seconds of real time. */
  step(dt: number, input: RunInput): void;
}

export interface RunOptions {
  /** Overrides for the default tuning numbers. */
  tuning?: Partial<Tuning>;
  /** The Moves the Runner can perform. Defaults to the standard set. */
  moves?: readonly Move[];
}

export function startRun(level: Level, options: RunOptions = {}): Run {
  const tuning: Tuning = { ...defaultTuning, ...options.tuning };
  const track = createTrack(level.track);
  const state: RunState = { distance: 0, offset: 0, height: 0, status: "running", move: null, bodyHeight: tuning.runnerHeight };
  const moves = new Map((options.moves ?? defaultMoves).map((move) => [move.name, move]));
  let activeMove: { move: Move; elapsed: number } | null = null;
  let requestedMove: MoveName | null = null;
  let accumulator = 0;
  let steer = 0;
  const maxOffset = Math.max(0, (track.width - tuning.runnerWidth) / 2);

  function tick(dt: number): void {
    if (requestedMove !== null) {
      const move = moves.get(requestedMove);
      if (move && activeMove === null) activeMove = { move, elapsed: 0 };
      requestedMove = null;
    }
    if (activeMove) {
      activeMove.elapsed += dt;
      if (activeMove.elapsed >= activeMove.move.duration(tuning) - 1e-9) activeMove = null;
    }
    state.move = activeMove?.move.name ?? null;
    state.height = activeMove ? activeMove.move.height(activeMove.elapsed, tuning) : 0;
    state.bodyHeight = activeMove ? activeMove.move.bodyHeight(activeMove.elapsed, tuning) : tuning.runnerHeight;

    state.distance += level.speed * dt;
    state.offset = clamp(state.offset + steer * tuning.sideSpeed * dt, -maxOffset, maxOffset);
  }

  return {
    state,
    track,
    step(dt, input) {
      steer = clamp(input.steer, -1, 1);
      if (input.move !== undefined) requestedMove = input.move;
      accumulator += dt;
      while (accumulator >= tuning.fixedDt - 1e-9) {
        tick(tuning.fixedDt);
        accumulator -= tuning.fixedDt;
      }
    },
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
