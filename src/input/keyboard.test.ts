import { describe, expect, it } from "vitest";
import { actionsFromKeys, noKeysHeld, pressKey, releaseKey } from "./keyboard";

describe("keyboard input", () => {
  it("does not steer when no keys are held", () => {
    expect(actionsFromKeys(noKeysHeld).steer).toBe(0);
  });

  it.each([
    ["KeyD", 1],
    ["ArrowRight", 1],
    ["KeyA", -1],
    ["ArrowLeft", -1],
  ])("steers while %s is held", (code, steer) => {
    expect(actionsFromKeys(pressKey(noKeysHeld, code)).steer).toBe(steer);
  });

  it("cancels out when steering left and right at once", () => {
    const held = pressKey(pressKey(noKeysHeld, "KeyA"), "ArrowRight");
    expect(actionsFromKeys(held).steer).toBe(0);
  });

  it("stops steering when the key is released", () => {
    const held = releaseKey(pressKey(noKeysHeld, "KeyD"), "KeyD");
    expect(actionsFromKeys(held).steer).toBe(0);
  });

  it("keeps steering while one of two same-direction keys is still held", () => {
    const held = releaseKey(pressKey(pressKey(noKeysHeld, "KeyD"), "ArrowRight"), "KeyD");
    expect(actionsFromKeys(held).steer).toBe(1);
  });

  it("ignores keys that are not mapped", () => {
    expect(actionsFromKeys(pressKey(noKeysHeld, "KeyQ")).steer).toBe(0);
  });
});
