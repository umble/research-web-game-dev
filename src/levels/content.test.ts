import { describe, expect, it } from "vitest";
import { findWayThrough, patternLevel } from "../checker/findWayThrough";
import { levels } from "./levels";
import { obstaclePatterns } from "./patterns";

/** Content that can't be passed without losing Health fails here. */
describe("every Obstacle Pattern can be passed", () => {
  const speeds = [...new Set(levels.map((level) => level.speed))];

  it.each(obstaclePatterns.flatMap((pattern) => speeds.map((speed) => ({ pattern, speed, id: pattern.id }))))(
    "$id at $speed m/s",
    ({ pattern, speed }) => {
      expect(findWayThrough(patternLevel(pattern, { speed }))).toMatchObject({ passed: true });
    },
  );
});

describe("every Level can be passed", () => {
  it.each(levels.map((level) => ({ level, id: level.id })))("$id", ({ level }) => {
    expect(findWayThrough(level)).toMatchObject({ passed: true });
  });
});
