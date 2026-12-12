import type { RunActions } from "../core/run";

/** The set of keys currently held down, by `KeyboardEvent.code`. */
export type HeldKeys = ReadonlySet<string>;

export const noKeysHeld: HeldKeys = new Set();

const steerLeftKeys = new Set(["KeyA", "ArrowLeft"]);
const steerRightKeys = new Set(["KeyD", "ArrowRight"]);

export function pressKey(held: HeldKeys, code: string): HeldKeys {
  return new Set(held).add(code);
}

export function releaseKey(held: HeldKeys, code: string): HeldKeys {
  const next = new Set(held);
  next.delete(code);
  return next;
}

/** Turn the held keys into the actions for the next simulation step. */
export function actionsFromKeys(held: HeldKeys): RunActions {
  const left = [...held].some((code) => steerLeftKeys.has(code));
  const right = [...held].some((code) => steerRightKeys.has(code));
  return { steer: (right ? 1 : 0) - (left ? 1 : 0) };
}
