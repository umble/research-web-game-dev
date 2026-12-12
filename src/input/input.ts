import type { MoveName } from "../core/moves";
import type { RunInput } from "../core/run";

/** A Run input, with the Move only when one is requested. */
export function runInput(steer: number, move?: MoveName): RunInput {
  return move ? { steer, move } : { steer };
}

/** Keyboard and touch together: a held steering key wins over a drag, and either can request a Move. */
export function mergeKeyboardAndTouch(keyboard: RunInput, touch: RunInput): RunInput {
  return runInput(keyboard.steer !== 0 ? keyboard.steer : touch.steer, keyboard.move ?? touch.move);
}
