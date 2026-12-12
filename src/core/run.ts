import type { Level } from "./level";
import { createTrack, type Track, type TrackPosition } from "./track";
import { defaultTuning, type Tuning } from "./tuning";

/** What the player asks the Runner to do during one step. */
export interface RunInput {
  /** Sideways steering, from -1 (full left) to 1 (full right). */
  steer: number;
}

export type RunStatus = "running";

/** The Runner's position is a Track position, so it can be passed straight to `track.toWorld`. */
export interface RunState extends TrackPosition {
  status: RunStatus;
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
}

export function startRun(level: Level, options: RunOptions = {}): Run {
  const tuning: Tuning = { ...defaultTuning, ...options.tuning };
  const track = createTrack(level.track);
  const state: RunState = { distance: 0, offset: 0, height: 0, status: "running" };
  let accumulator = 0;
  let steer = 0;
  const maxOffset = Math.max(0, (level.track.width - tuning.runnerWidth) / 2);

  function tick(dt: number): void {
    state.distance += level.speed * dt;
    state.offset = clamp(state.offset + steer * tuning.sideSpeed * dt, -maxOffset, maxOffset);
  }

  return {
    state,
    track,
    step(dt, input) {
      steer = clamp(input.steer, -1, 1);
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
