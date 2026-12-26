import type { RunEvent } from "../core/run";

/** The sound effects the game plays. Each has a file of the same name in `sfx/`. */
export type SoundName = "jump" | "slide" | "hit" | "coin" | "powerUp" | "fall" | "finish";

export const soundNames: readonly SoundName[] = ["jump", "slide", "hit", "coin", "powerUp", "fall", "finish"];

/** The sound a Run event makes, if any. A Shield absorbing a Hit, and a Boost smashing through, still sound like a Hit. */
export function soundFor(event: RunEvent): SoundName | undefined {
  switch (event.type) {
    case "moveStarted":
      return event.move === "jump" || event.move === "slide" ? event.move : undefined;
    case "hit":
    case "shieldAbsorbed":
    case "smashed":
      return "hit";
    case "coinCollected":
      return "coin";
    case "powerUpCollected":
      return "powerUp";
    case "fall":
      return "fall";
    case "finished":
      return "finish";
    case "respawn":
    case "failed":
      return undefined;
  }
}

/** The sounds for one step's events, each at most once, so a Magnet pulling in many Coins at once doesn't stack up. */
export function soundsFor(events: readonly RunEvent[]): SoundName[] {
  return [...new Set(events.map(soundFor).filter((name) => name !== undefined))];
}
