import { describe, expect, it } from "vitest";
import { mergeKeyboardAndTouch, runInput } from "./input";

describe("runInput", () => {
  it("includes a Move only when one is requested", () => {
    expect(runInput(0.5)).toEqual({ steer: 0.5 });
    expect(runInput(0, "jump")).toEqual({ steer: 0, move: "jump" });
  });
});

describe("merging keyboard and touch input", () => {
  it("lets a held steering key win over a drag", () => {
    expect(mergeKeyboardAndTouch({ steer: -1 }, { steer: 0.5 }).steer).toBe(-1);
  });

  it("steers by touch when no steering key is held", () => {
    expect(mergeKeyboardAndTouch({ steer: 0 }, { steer: 0.5 }).steer).toBe(0.5);
  });

  it("takes a Move from either, the keyboard's first", () => {
    expect(mergeKeyboardAndTouch({ steer: 0 }, { steer: 0, move: "slide" })).toEqual({ steer: 0, move: "slide" });
    expect(mergeKeyboardAndTouch({ steer: 0, move: "jump" }, { steer: 0, move: "slide" }).move).toBe("jump");
    expect(mergeKeyboardAndTouch({ steer: 0 }, { steer: 0 })).toEqual({ steer: 0 });
  });
});
