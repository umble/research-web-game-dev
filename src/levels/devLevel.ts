import type { Level, ObstaclePattern, PowerUpSpec } from "../core/level";
import { blockLeft, blockRight, gap, jumpOne, jumpThenSlide, slideOne, weave } from "./patterns";

/** A copy of `pattern` with a Power-up placed in it, ahead of its Obstacles. */
function withPowerUp(pattern: ObstaclePattern, powerUp: PowerUpSpec): ObstaclePattern {
  return { ...pattern, id: `${pattern.id}+${powerUp.kind}`, powerUps: [...(pattern.powerUps ?? []), powerUp] };
}

/** A winding, hilly Level used while the real Levels are built. */
export const devLevel: Level = {
  id: "dev-winding",
  speed: 12,
  finishLine: 1040,
  track: {
    width: 6,
    // Mostly walled, with open stretches to practise on: right side open 300–420 m, both open 600–700 m.
    sideWalls: [
      { side: "both", from: 0, to: 300 },
      { side: "left", from: 300, to: 420 },
      { side: "both", from: 420, to: 600 },
      { side: "both", from: 700, to: 1100 },
    ],
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: -60 },
      { x: 25, y: 3, z: -140 },
      { x: 10, y: 8, z: -230 },
      { x: -40, y: 6, z: -300 },
      { x: -60, y: 1, z: -390 },
      { x: -20, y: 0, z: -480 },
      { x: 40, y: 5, z: -540 },
      { x: 70, y: 10, z: -630 },
      { x: 30, y: 7, z: -720 },
      { x: -30, y: 2, z: -790 },
      { x: -20, y: 0, z: -890 },
      { x: 20, y: 4, z: -980 },
      { x: 0, y: 0, z: -1080 },
    ],
  },
  patterns: [
    { at: 60, pattern: blockLeft },
    { at: 110, pattern: jumpOne },
    { at: 160, pattern: withPowerUp(blockRight, { kind: "magnet", at: -12, offset: 0 }) },
    { at: 210, pattern: slideOne },
    { at: 270, pattern: withPowerUp(weave, { kind: "shield", at: -8, offset: 1.5 }) },
    { at: 340, pattern: jumpThenSlide },
    { at: 385, pattern: gap },
    { at: 410, pattern: blockLeft },
    { at: 450, pattern: jumpOne },
    { at: 500, pattern: withPowerUp(weave, { kind: "boost", at: -10, offset: 0 }) },
    { at: 570, pattern: slideOne },
    { at: 620, pattern: jumpThenSlide },
    { at: 655, pattern: gap },
    { at: 700, pattern: withPowerUp(blockRight, { kind: "heal", at: -8, offset: -1.5 }) },
    { at: 740, pattern: weave },
    { at: 810, pattern: jumpOne },
    { at: 850, pattern: slideOne },
    { at: 880, pattern: gap },
    { at: 900, pattern: withPowerUp(jumpThenSlide, { kind: "shield", at: -8, offset: 0 }) },
    { at: 970, pattern: weave },
  ],
};
