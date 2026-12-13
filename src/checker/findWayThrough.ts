import type { Level, ObstaclePattern } from "../core/level";
import { defaultMoves } from "../core/moves";
import { startRun, type Run, type RunInput, type RunOptions } from "../core/run";
import { defaultTuning } from "../core/tuning";

/** One input held for a while: playing these back in order drives a Run through. */
export interface TimedInput {
  readonly input: RunInput;
  readonly duration: number;
}

export type CheckResult =
  | { readonly passed: true; readonly inputs: readonly TimedInput[] }
  /** `furthest` is the furthest distance, in metres, any attempt reached without losing Health. */
  | { readonly passed: false; readonly furthest: number };

export interface CheckOptions extends RunOptions {
  /** How often the automated Runner may change its input, in seconds. Defaults to 0.1. */
  decisionInterval?: number;
  /**
   * How far back, in seconds of running, the search will undo choices to get past a dead end.
   * Defaults to 3: in 1 s the Runner can steer across the Track and finish any Move, so choices made
   * longer ago than that cannot change what is possible at the dead end.
   */
  maxBacktrack?: number;
}

const DEFAULT_DECISION_INTERVAL = 0.1;
const DEFAULT_MAX_BACKTRACK = 3;

/**
 * Search for a way to the Finish Line without losing Health, by steering, Jumping and Sliding.
 *
 * It drives the Run only through its public interface: every few fixed steps it forks the Run and
 * tries each input; a branch that loses Health is abandoned. States already found to be dead ends
 * are remembered, so the search never explores the same situation twice. It gives up once getting
 * past the furthest dead end would mean undoing more than `maxBacktrack` seconds of choices.
 */
export function findWayThrough(level: Level, options: CheckOptions = {}): CheckResult {
  const fixedDt = options.tuning?.fixedDt ?? defaultTuning.fixedDt;
  const stepsPerDecision = Math.max(1, Math.round((options.decisionInterval ?? DEFAULT_DECISION_INTERVAL) / fixedDt));
  const duration = stepsPerDecision * fixedDt;
  const maxBacktrack = Math.round((options.maxBacktrack ?? DEFAULT_MAX_BACKTRACK) / duration);
  const moveNames = (options.moves ?? defaultMoves).map((move) => move.name);
  const candidates: RunInput[] = [
    ...[0, -1, 1].map((steer) => ({ steer })),
    ...moveNames.flatMap((move) => [0, -1, 1].map((steer) => ({ steer, move }))),
  ];

  const start = startRun(level, options);
  const startingHealth = start.state.health;
  const deadEnds = new Set<string>();
  const path: TimedInput[] = [];
  let furthest = 0;
  let deepest = 0;
  let gaveUp = false;

  /** Explore on from `run`; `moveAge` is how many decisions ago its current Move started. */
  function explore(run: Run, decision: number, moveAge: number): boolean {
    if (run.state.status === "finished") return true;
    deepest = Math.max(deepest, decision);
    if (decision < deepest - maxBacktrack) {
      gaveUp = true;
      return false;
    }
    const key = `${decision}|${run.state.offset.toFixed(3)}|${run.state.move ?? "-"}|${run.state.move ? moveAge : 0}`;
    if (deadEnds.has(key)) return false;

    for (const input of candidates) {
      if (input.move !== undefined && run.state.move !== null) continue; // a Move can't start mid-Move
      const next = run.fork();
      let moveStarted = false;
      let lostHealth = false;
      for (let i = 0; i < stepsPerDecision && next.state.status === "running"; i++) {
        next.step(fixedDt, i === 0 ? input : { steer: input.steer });
        if (next.events.some((e) => e.type === "moveStarted")) moveStarted = true;
        if (next.state.health < startingHealth) {
          lostHealth = true;
          break;
        }
      }
      if (lostHealth) continue;
      furthest = Math.max(furthest, next.state.distance);

      path.push({ input, duration });
      if (explore(next, decision + 1, moveStarted ? 1 : moveAge + 1)) return true;
      path.pop();
      if (gaveUp) return false;
    }
    deadEnds.add(key);
    return false;
  }

  return explore(start, 0, 0) ? { passed: true, inputs: path } : { passed: false, furthest };
}

/** Run-up before a pattern, and run-out after it, in seconds at the test Level's speed. */
const PATTERN_LEAD_TIME = 2;
const PATTERN_TRACK_WIDTH = 6;

/**
 * A short, straight, walled Level holding just `pattern`: enough Track to get set before it and to
 * finish after it. Used to check each Obstacle Pattern on its own.
 */
export function patternLevel(pattern: ObstaclePattern, options: { speed: number; width?: number }): Level & { finishLine: number } {
  const lead = options.speed * PATTERN_LEAD_TIME;
  const length = Math.max(
    0,
    ...pattern.obstacles.map((o) => o.at + (o.kind === "gap" ? o.length : defaultTuning.obstacleDepth)),
  );
  const finishLine = lead + length + lead;
  const trackLength = finishLine + lead;
  return {
    id: `pattern-${pattern.id}`,
    speed: options.speed,
    finishLine,
    track: {
      points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -trackLength }],
      width: options.width ?? PATTERN_TRACK_WIDTH,
      sideWalls: [{ side: "both", from: 0, to: trackLength }],
    },
    patterns: [{ at: lead, pattern }],
  };
}
