import type { Tuning } from "./tuning";

/** Names a Move; the player asks for a Move by name. */
export type MoveName = string;

/**
 * A Move the Runner can perform on command. Each Move is self-contained: it describes its own
 * timing and shape, and the Run plays it. New Moves are added by registering another Move.
 */
export interface Move {
  readonly name: MoveName;
  /** Whether this Move can start while `active` is being performed (null when just running). Starting replaces it. */
  canStart(active: MoveName | null): boolean;
  /** How long the Move lasts, in seconds. */
  duration(tuning: Tuning): number;
  /** The Runner's height above the Track `t` seconds into the Move, in metres. */
  height(t: number, tuning: Tuning): number;
  /** Height of the Runner's body (its collision box) `t` seconds into the Move, in metres. */
  bodyHeight(t: number, tuning: Tuning): number;
}

/** Jump: a fixed parabolic arc that peaks halfway through. */
export const jump: Move = {
  name: "jump",
  canStart: (active) => active === null,
  duration: (tuning) => tuning.jumpDuration,
  height(t, tuning) {
    const progress = t / tuning.jumpDuration;
    return 4 * tuning.jumpHeight * progress * (1 - progress);
  },
  bodyHeight: (_t, tuning) => tuning.runnerHeight,
};

/** Slide: the Runner stays on the Track with a lowered body for a fixed time. */
export const slide: Move = {
  name: "slide",
  canStart: (active) => active === null,
  duration: (tuning) => tuning.slideDuration,
  height: () => 0,
  bodyHeight: (_t, tuning) => tuning.slideBodyHeight,
};

/** The Moves every Run has unless told otherwise. */
export const defaultMoves: readonly Move[] = [jump, slide];
