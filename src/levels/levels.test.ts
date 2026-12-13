import { describe, expect, it } from "vitest";
import { levelById, levelOrder, levels } from "./levels";

describe("Level list", () => {
  it("has at least one Level, each with a unique id", () => {
    expect(levels.length).toBeGreaterThan(0);
    expect(new Set(levelOrder).size).toBe(levels.length);
  });

  it("finds each Level by its id", () => {
    for (const level of levels) expect(levelById(level.id)).toBe(level);
  });

  it("rejects an unknown id", () => {
    expect(() => levelById("nope")).toThrow();
  });
});
