import type { PatternPlacement, PowerUpKind } from "./level";
import type { TrackBox } from "./obstacles";
import type { Tuning } from "./tuning";

/** A Power-up on the Track, resolved from its pattern placement. `collected` changes as the Run goes. */
export interface PowerUp {
  kind: PowerUpKind;
  /** Distance along the Track of the Power-up's centre, in metres. */
  distance: number;
  /** Sideways position of its centre, in metres; positive is right. */
  offset: number;
  /** Height of its centre above the Track, in metres. */
  height: number;
  collected: boolean;
}

/** Turn a Level's pattern placements into Power-ups, in order along the Track. */
export function resolvePowerUps(placements: readonly PatternPlacement[], tuning: Tuning): PowerUp[] {
  return placements
    .flatMap(({ at, pattern }) =>
      (pattern.powerUps ?? []).map((spec) => ({
        kind: spec.kind,
        distance: at + spec.at,
        offset: spec.offset,
        height: spec.height ?? tuning.powerUpHeight,
        collected: false,
      })),
    )
    .sort((a, b) => a.distance - b.distance);
}

/** A Power-up's pickup box in Track coordinates. */
export function powerUpBox(powerUp: PowerUp, tuning: Tuning): TrackBox {
  const half = tuning.powerUpSize / 2;
  return {
    distance: powerUp.distance - half,
    depth: tuning.powerUpSize,
    left: powerUp.offset - half,
    right: powerUp.offset + half,
    bottom: powerUp.height - half,
    top: powerUp.height + half,
  };
}
