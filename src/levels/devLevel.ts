import type { Level } from "../core/level";

/** A plain straight Level used while the real Levels are built. */
export const devLevel: Level = {
  id: "dev-straight",
  speed: 12,
  track: { length: 1000, width: 6 },
};
