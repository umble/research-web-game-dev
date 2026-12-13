import type { PowerUpKind } from "../core/level";

/** Each Power-up kind has its own colour, shared by its pickup in the world and its timer on screen. */
export const POWER_UP_COLOURS: Record<PowerUpKind, string> = {
  shield: "#4cc9f0",
  heal: "#ff4d6d",
  magnet: "#e05cff",
  boost: "#80ed99",
};
