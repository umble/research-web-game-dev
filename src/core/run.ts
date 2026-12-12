import type { Level } from "./level";
import { defaultTuning, type Tuning } from "./tuning";

/** What the player asks the Runner to do during one step. */
export interface RunActions {
  /** Sideways steering, from -1 (full left) to 1 (full right). */
  steer: number;
}

export type RunStatus = "running";

export interface RunState {
  /** Distance travelled along the Track, in metres. */
  distance: number;
  /** Sideways offset from the Track's centre, in metres; positive is right. */
  offset: number;
  status: RunStatus;
}

export interface Run {
  readonly state: Readonly<RunState>;
  /** Advance the Run by `dt` seconds of real time. */
  step(dt: number, actions: RunActions): void;
}

export interface RunOptions {
  /** Overrides for the default tuning numbers. */
  tuning?: Partial<Tuning>;
}

export function startRun(level: Level, options: RunOptions = {}): Run {
  const tuning: Tuning = { ...defaultTuning, ...options.tuning };
  const state: RunState = { distance: 0, offset: 0, status: "running" };
  let accumulator = 0;
  let steer = 0;
  const maxOffset = Math.max(0, (level.track.width - tuning.runnerWidth) / 2);

  function tick(dt: number): void {
    state.distance += level.speed * dt;
    state.offset = clamp(state.offset + steer * tuning.sideSpeed * dt, -maxOffset, maxOffset);
  }

  return {
    state,
    step(dt, actions) {
      steer = clamp(actions.steer, -1, 1);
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
