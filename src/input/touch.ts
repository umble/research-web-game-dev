import { jump, slide, type MoveName } from "../core/moves";
import type { RunInput } from "../core/run";
import type { Tuning } from "../core/tuning";
import { runInput } from "./input";

/** Where a finger is: CSS pixels with y growing downward, and a time in seconds. */
export interface TouchPoint {
  readonly x: number;
  readonly y: number;
  readonly time: number;
}

/**
 * What one finger is doing. A touch starts `undecided`; the first movement past a threshold makes it
 * a `drag` (steering) or a `flick` (a Move), and it stays that until the finger lifts: to Jump while
 * steering, the player lifts the finger and flicks.
 */
export interface TouchState {
  readonly gesture: "none" | "undecided" | "drag" | "flick";
  readonly start?: TouchPoint;
  /** Steer from -1 to 1 while dragging, from how far the finger is sideways of where it started; 0 otherwise. */
  readonly steer: number;
  readonly requestedMove?: MoveName;
}

export type TouchTuning = Pick<
  Tuning,
  "touchDragStartDistance" | "touchFullSteerDistance" | "touchFlickDistance" | "touchFlickMinSpeed" | "touchFlickMaxTime"
>;

export const noTouch: TouchState = { gesture: "none", steer: 0 };

/** A finger went down: a fresh gesture starts. A Move requested earlier and not yet used is kept. */
export function touchStart(touch: TouchState, point: TouchPoint): TouchState {
  return { gesture: "undecided", start: point, steer: 0, requestedMove: touch.requestedMove };
}

export function touchMove(touch: TouchState, point: TouchPoint, tuning: TouchTuning): TouchState {
  if (!touch.start) return touch;
  const dx = point.x - touch.start.x;
  if (touch.gesture === "drag") return { ...touch, steer: steerFor(dx, tuning) };
  if (touch.gesture !== "undecided") return touch;

  const flick = flickMove(touch.start, point, tuning);
  if (flick) return { ...touch, gesture: "flick", requestedMove: flick };
  // Mostly sideways is a drag; so is any sideways movement once the touch is too old to be a flick.
  const dy = point.y - touch.start.y;
  const tooLateToFlick = point.time - touch.start.time > tuning.touchFlickMaxTime;
  if (Math.abs(dx) >= tuning.touchDragStartDistance && (Math.abs(dx) >= Math.abs(dy) || tooLateToFlick)) {
    return { ...touch, gesture: "drag", steer: steerFor(dx, tuning) };
  }
  return touch;
}

/** The finger lifted: steering stops. A flick only seen at the lift still counts. */
export function touchEnd(touch: TouchState, point: TouchPoint, tuning: TouchTuning): TouchState {
  const flick = touch.gesture === "undecided" && touch.start ? flickMove(touch.start, point, tuning) : null;
  return { ...noTouch, requestedMove: flick ?? touch.requestedMove };
}

/** The input for the next simulation step, and the touch with the requested Move used up. */
export function takeTouchInput(touch: TouchState): { input: RunInput; touch: TouchState } {
  return { input: runInput(touch.steer, touch.requestedMove), touch: { gesture: touch.gesture, start: touch.start, steer: touch.steer } };
}

function steerFor(dx: number, tuning: TouchTuning): number {
  return Math.max(-1, Math.min(1, dx / tuning.touchFullSteerDistance));
}

/** The Move a finger's movement from `start` to `point` flicks, or null if it is not a flick. */
function flickMove(start: TouchPoint, point: TouchPoint, tuning: TouchTuning): MoveName | null {
  const dx = point.x - start.x;
  const dy = point.y - start.y;
  const elapsed = point.time - start.time;
  const isFlick =
    Math.abs(dy) > Math.abs(dx) &&
    Math.abs(dy) >= tuning.touchFlickDistance &&
    elapsed <= tuning.touchFlickMaxTime &&
    Math.abs(dy) >= tuning.touchFlickMinSpeed * elapsed;
  if (!isFlick) return null;
  return dy < 0 ? jump.name : slide.name;
}
