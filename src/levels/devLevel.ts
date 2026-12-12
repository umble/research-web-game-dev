import type { Level, ObstaclePattern } from "../core/level";

const jumpOne: ObstaclePattern = { id: "jump-one", obstacles: [{ kind: "barrier", at: 0 }] };
const slideOne: ObstaclePattern = { id: "slide-one", obstacles: [{ kind: "overhead", at: 0 }] };
const blockLeft: ObstaclePattern = { id: "block-left", obstacles: [{ kind: "block", at: 0, offset: -1.5, width: 3 }] };
const blockRight: ObstaclePattern = { id: "block-right", obstacles: [{ kind: "block", at: 0, offset: 1.5, width: 3 }] };
const weave: ObstaclePattern = {
  id: "weave",
  obstacles: [
    { kind: "block", at: 0, offset: -1.5, width: 3 },
    { kind: "block", at: 18, offset: 1.5, width: 3 },
  ],
};
const jumpThenSlide: ObstaclePattern = {
  id: "jump-then-slide",
  obstacles: [
    { kind: "barrier", at: 0 },
    { kind: "overhead", at: 16 },
  ],
};

/** A winding, hilly Level used while the real Levels are built. */
export const devLevel: Level = {
  id: "dev-winding",
  speed: 12,
  track: {
    width: 6,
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
    { at: 160, pattern: blockRight },
    { at: 210, pattern: slideOne },
    { at: 270, pattern: weave },
    { at: 340, pattern: jumpThenSlide },
    { at: 410, pattern: blockLeft },
    { at: 450, pattern: jumpOne },
    { at: 500, pattern: weave },
    { at: 570, pattern: slideOne },
    { at: 620, pattern: jumpThenSlide },
    { at: 700, pattern: blockRight },
    { at: 740, pattern: weave },
    { at: 810, pattern: jumpOne },
    { at: 850, pattern: slideOne },
    { at: 900, pattern: jumpThenSlide },
    { at: 970, pattern: weave },
  ],
};
