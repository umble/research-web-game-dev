import type { Level, ObstaclePattern } from "../core/level";
import { defaultMoves, type Move } from "../core/moves";
import { resolveObstacles } from "../core/obstacles";
import { startRun, type Run, type RunInput, type RunOptions } from "../core/run";
import { defaultTuning, type Tuning } from "../core/tuning";

/** One input held for a while: playing these back in order drives a Run through. */
export interface TimedInput {
  readonly input: RunInput;
  readonly duration: number;
}

export type CheckResult =
  /** `inputs` drive the Level with its Power-ups left out, as the search saw it. */
  | { readonly passed: true; readonly inputs: readonly TimedInput[] }
  | {
      readonly passed: false;
      /** "no way through": every possibility was tried. "search limit reached": the search gave up first. */
      readonly reason: "no way through" | "search limit reached";
      /** The furthest distance, in metres, any branch of the search reached without losing Health. */
      readonly furthest: number;
    };

export interface CheckOptions extends RunOptions {
  /** How often the automated Runner may change its input, in seconds. Defaults to 0.1. */
  decisionInterval?: number;
  /**
   * How many branches (one input tried for one decision) the search may try before giving up.
   * Passable content needs few; the limit only matters when the search is struggling. Defaults to 50 000.
   */
  maxBranches?: number;
}

const DEFAULT_DECISION_INTERVAL = 0.1;
const DEFAULT_MAX_BRANCHES = 50_000;
const STEERS = [0, -1, 1] as const;

/**
 * Search for a way to the Finish Line without losing Health, by steering and starting Moves.
 *
 * Power-ups are left out: they are optional pickups the player might miss, so content must be
 * passable without a Shield to absorb a Hit or a Boost to smash through.
 *
 * It drives the Run only through its public interface: at each decision it forks the Run and tries
 * each input; a branch that loses Health is abandoned. Situations already found to be dead ends are
 * remembered, so none is explored twice, and the search is complete: unless it reaches `maxBranches`,
 * "no way through" means there really is none at this decision interval.
 *
 * A situation is the decision number (which fixes the distance, at the Level's constant speed, with no
 * Boost), the sideways offset, and the current Move with how long ago it started. Anything new that
 * changes what can happen next must be added to it, or passable branches could be pruned.
 */
export function findWayThrough(level: Level, options: CheckOptions = {}): CheckResult {
  const fixedDt = options.tuning?.fixedDt ?? defaultTuning.fixedDt;
  const stepsPerDecision = Math.max(1, Math.round((options.decisionInterval ?? DEFAULT_DECISION_INTERVAL) / fixedDt));
  const decisionDuration = stepsPerDecision * fixedDt;
  const maxBranches = options.maxBranches ?? DEFAULT_MAX_BRANCHES;
  const moves = options.moves ?? defaultMoves;
  const candidates: { steer: number; move?: Move }[] = [
    ...STEERS.map((steer) => ({ steer })),
    ...moves.flatMap((move) => STEERS.map((steer) => ({ steer, move }))),
  ];

  const start = startRun(withoutPowerUps(level), options);
  const startingHealth = start.state.health;
  const deadEnds = new Set<string>();
  const route: TimedInput[] = [];
  let furthest = 0;
  let branches = 0;

  /** Explore on from `run`; `moveAge` is how many decisions ago its current Move started. */
  function explore(run: Run, decision: number, moveAge: number): boolean {
    if (run.state.status === "finished") return true;
    const situation = `${decision}|${run.state.offset.toFixed(3)}|${run.state.move ?? "-"}|${run.state.move ? moveAge : 0}`;
    if (deadEnds.has(situation)) return false;

    for (const candidate of candidates) {
      const { move } = candidate;
      if (move && !move.canStart(run.state.move)) continue;
      if (branches >= maxBranches) return false;
      branches += 1;

      const input: RunInput = move ? { steer: candidate.steer, move: move.name } : { steer: candidate.steer };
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

      route.push({ input, duration: decisionDuration });
      if (explore(next, decision + 1, moveStarted ? 1 : moveAge + 1)) return true;
      route.pop();
    }
    // Only a fully explored situation is a dead end; one cut short by the limit is not known to be.
    if (branches < maxBranches) deadEnds.add(situation);
    return false;
  }

  if (explore(start, 0, 0)) return { passed: true, inputs: route };
  return { passed: false, reason: branches >= maxBranches ? "search limit reached" : "no way through", furthest };
}

function withoutPowerUps(level: Level): Level {
  return { ...level, patterns: level.patterns?.map(({ at, pattern }) => ({ at, pattern: { ...pattern, powerUps: [] } })) };
}

/** Run-up before a pattern, and run-out after it, in seconds at the test Level's speed. */
const PATTERN_LEAD_TIME = 2;

/**
 * A short, straight, walled Level holding just `pattern`, on a Track of the given width: enough Track
 * to get set before it and to finish after it. Used to check each Obstacle Pattern on its own.
 */
export function patternLevel(
  pattern: ObstaclePattern,
  options: { speed: number; width: number; tuning?: Partial<Tuning> },
): Level & { finishLine: number } {
  const tuning = { ...defaultTuning, ...options.tuning };
  const lead = options.speed * PATTERN_LEAD_TIME;
  const obstacles = resolveObstacles([{ at: 0, pattern }], options.width, tuning);
  const length = Math.max(0, ...obstacles.map((o) => o.distance + o.depth));
  const finishLine = lead + length + lead;
  const trackLength = finishLine + lead;
  return {
    id: `pattern-${pattern.id}`,
    speed: options.speed,
    finishLine,
    track: {
      points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -trackLength }],
      width: options.width,
      sideWalls: [{ side: "both", from: 0, to: trackLength }],
    },
    patterns: [{ at: lead, pattern }],
  };
}
