import { jump, slide, type MoveName } from "../core/moves";
import type { RunInput } from "../core/run";

/** What the keyboard knows: keys held down (by `KeyboardEvent.code`) and a Move pressed but not yet used. */
export interface KeyboardState {
  readonly held: ReadonlySet<string>;
  readonly requestedMove?: MoveName;
}

export const noKeys: KeyboardState = { held: new Set() };

const steerLeftKeys = new Set(["KeyA", "ArrowLeft"]);
const steerRightKeys = new Set(["KeyD", "ArrowRight"]);
const moveKeys: ReadonlyMap<string, MoveName> = new Map([
  ["KeyW", jump.name],
  ["ArrowUp", jump.name],
  ["Space", jump.name],
  ["KeyS", slide.name],
  ["ArrowDown", slide.name],
]);

/** Whether the game uses this key, so the page should not also act on it (for example, scrolling). */
export function isGameKey(code: string): boolean {
  return steerLeftKeys.has(code) || steerRightKeys.has(code) || moveKeys.has(code);
}

/** A key went down. Auto-repeat of a key already held changes nothing, so Moves fire once per press. */
export function pressKey(keyboard: KeyboardState, code: string): KeyboardState {
  if (keyboard.held.has(code)) return keyboard;
  const held = new Set(keyboard.held).add(code);
  return { held, requestedMove: moveKeys.get(code) ?? keyboard.requestedMove };
}

export function releaseKey(keyboard: KeyboardState, code: string): KeyboardState {
  const held = new Set(keyboard.held);
  held.delete(code);
  return { ...keyboard, held };
}

/** The input for the next simulation step, and the keyboard with the requested Move used up. */
export function takeInput(keyboard: KeyboardState): { input: RunInput; keyboard: KeyboardState } {
  const isHeld = (keys: ReadonlySet<string>) => [...keyboard.held].some((code) => keys.has(code));
  const steer = (isHeld(steerRightKeys) ? 1 : 0) - (isHeld(steerLeftKeys) ? 1 : 0);
  const input: RunInput = keyboard.requestedMove ? { steer, move: keyboard.requestedMove } : { steer };
  return { input, keyboard: { held: keyboard.held } };
}
