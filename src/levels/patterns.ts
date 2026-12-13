/** The Obstacle Patterns Levels are built from. Every one must be passable without losing Health (see content.test.ts). */
import type { CoinSpec, ObstaclePattern } from "../core/level";

/** `count` Coins in a line along the Track, 3 m apart, starting at `at`. */
function coinRow(at: number, count: number, offset: number, height?: number): CoinSpec[] {
  return Array.from({ length: count }, (_, i) => ({ at: at + i * 3, offset, height }));
}

export const jumpOne: ObstaclePattern = {
  id: "jump-one",
  obstacles: [{ kind: "barrier", at: 0 }],
  coins: coinRow(-3, 3, 0, 2.2), // above the Barrier: Jump for them
};
export const slideOne: ObstaclePattern = {
  id: "slide-one",
  obstacles: [{ kind: "overhead", at: 0 }],
  coins: coinRow(-3, 3, 0, 0.4), // under the Overhead: Slide for them
};
export const blockLeft: ObstaclePattern = {
  id: "block-left",
  obstacles: [{ kind: "block", at: 0, offset: -1.5, width: 3 }],
  coins: coinRow(-6, 4, 1.5),
};
export const blockRight: ObstaclePattern = {
  id: "block-right",
  obstacles: [{ kind: "block", at: 0, offset: 1.5, width: 3 }],
  coins: coinRow(-6, 4, -1.5),
};
export const weave: ObstaclePattern = {
  id: "weave",
  obstacles: [
    { kind: "block", at: 0, offset: -1.5, width: 3 },
    { kind: "block", at: 18, offset: 1.5, width: 3 },
  ],
  coins: [...coinRow(-3, 3, 1.5), ...coinRow(15, 3, -1.5)],
};
export const gap: ObstaclePattern = { id: "gap", obstacles: [{ kind: "gap", at: 0, length: 3 }] };
export const jumpThenSlide: ObstaclePattern = {
  id: "jump-then-slide",
  obstacles: [
    { kind: "barrier", at: 0 },
    { kind: "overhead", at: 16 },
  ],
};

/** Every Obstacle Pattern, for checking. */
export const obstaclePatterns: readonly ObstaclePattern[] = [jumpOne, slideOne, blockLeft, blockRight, weave, gap, jumpThenSlide];
