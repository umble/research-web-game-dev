import { describe, expect, it } from "vitest";
import { isGameKey, noKeys, pressKey, releaseKey, takeInput, type KeyboardState } from "./keyboard";

function press(...codes: string[]): KeyboardState {
  return codes.reduce(pressKey, noKeys);
}

describe("keyboard input", () => {
  it("does not steer when no keys are held", () => {
    expect(takeInput(noKeys).input.steer).toBe(0);
  });

  it.each([
    ["KeyD", 1],
    ["ArrowRight", 1],
    ["KeyA", -1],
    ["ArrowLeft", -1],
  ])("steers while %s is held", (code, steer) => {
    expect(takeInput(press(code)).input.steer).toBe(steer);
  });

  it("cancels out when steering left and right at once", () => {
    expect(takeInput(press("KeyA", "ArrowRight")).input.steer).toBe(0);
  });

  it("stops steering when the key is released", () => {
    expect(takeInput(releaseKey(press("KeyD"), "KeyD")).input.steer).toBe(0);
  });

  it("keeps steering while one of two same-direction keys is still held", () => {
    expect(takeInput(releaseKey(press("KeyD", "ArrowRight"), "KeyD")).input.steer).toBe(1);
  });

  it("ignores keys that are not mapped", () => {
    expect(takeInput(press("KeyQ")).input).toEqual({ steer: 0 });
  });

  it.each([
    ["KeyW", "jump"],
    ["ArrowUp", "jump"],
    ["Space", "jump"],
    ["KeyS", "slide"],
    ["ArrowDown", "slide"],
  ])("asks for a Move once when %s is pressed", (code, move) => {
    const first = takeInput(press(code));
    expect(first.input.move).toBe(move);

    const next = takeInput(first.keyboard);
    expect(next.input.move).toBeUndefined();
  });

  it("does not repeat a Move while the key is held down", () => {
    const afterFirst = takeInput(press("Space")).keyboard;

    const repeated = takeInput(pressKey(afterFirst, "Space"));

    expect(repeated.input.move).toBeUndefined();
  });

  it("asks for the Move again after the key is released and pressed again", () => {
    const afterFirst = takeInput(press("Space")).keyboard;

    const again = takeInput(pressKey(releaseKey(afterFirst, "Space"), "Space"));

    expect(again.input.move).toBe("jump");
  });

  it("knows which keys the game uses, so the page does not also act on them", () => {
    expect(["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyA", "KeyW"].every(isGameKey)).toBe(true);
    expect(isGameKey("Tab")).toBe(false);
  });
});
