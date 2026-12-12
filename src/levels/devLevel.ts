import type { Level } from "../core/level";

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
};
