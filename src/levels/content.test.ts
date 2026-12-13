import { describe, expect, it } from "vitest";
import { findWayThrough, patternLevel, type CheckResult } from "../checker/findWayThrough";
import { levels } from "./levels";
import { obstaclePatterns } from "./patterns";

/** What went wrong, for a failing check's message. */
function explain(result: CheckResult): string {
  return result.passed ? "passed" : `${result.reason}; the search got to ${result.furthest.toFixed(1)} m at best without losing Health`;
}

/** Content that can't be passed without losing Health fails here. */
describe("every Obstacle Pattern can be passed", () => {
  // Each pattern on its own, at every speed and Track width a Level uses.
  const settings = [...new Map(levels.map((level) => [`${level.speed}|${level.track.width}`, { speed: level.speed, width: level.track.width }])).values()];

  it.each(obstaclePatterns.flatMap((pattern) => settings.map((setting) => ({ pattern, ...setting, id: pattern.id }))))(
    "$id at $speed m/s on a $width m Track",
    ({ pattern, speed, width }) => {
      const result = findWayThrough(patternLevel(pattern, { speed, width }));
      expect(result.passed, explain(result)).toBe(true);
    },
  );
});

describe("every Level can be passed", () => {
  it.each(levels.map((level) => ({ level, id: level.id })))("$id", ({ level }) => {
    const result = findWayThrough(level);
    expect(result.passed, explain(result)).toBe(true);
  });
});
