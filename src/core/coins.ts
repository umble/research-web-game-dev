import type { PatternPlacement } from "./level";
import type { TrackBox } from "./obstacles";
import type { Tuning } from "./tuning";

/** A Coin on the Track, resolved from its pattern placement. `collected` changes as the Run goes. */
export interface Coin {
  /** Distance along the Track of the Coin's centre, in metres. */
  distance: number;
  /** Sideways position of its centre, in metres; positive is right. */
  offset: number;
  /** Height of its centre above the Track, in metres. */
  height: number;
  collected: boolean;
}

/** Turn a Level's pattern placements into Coins, in order along the Track. */
export function resolveCoins(placements: readonly PatternPlacement[], tuning: Tuning): Coin[] {
  return placements
    .flatMap(({ at, pattern }) =>
      (pattern.coins ?? []).map((spec) => ({
        distance: at + spec.at,
        offset: spec.offset,
        height: spec.height ?? tuning.coinHeight,
        collected: false,
      })),
    )
    .sort((a, b) => a.distance - b.distance);
}

/** A Coin's pickup box in Track coordinates. */
export function coinBox(coin: Coin, tuning: Tuning): TrackBox {
  const half = tuning.coinSize / 2;
  return {
    distance: coin.distance - half,
    depth: tuning.coinSize,
    left: coin.offset - half,
    right: coin.offset + half,
    bottom: coin.height - half,
    top: coin.height + half,
  };
}
