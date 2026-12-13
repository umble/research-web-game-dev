import type { ObstacleKind, ObstacleSpec, PatternPlacement } from "./level";
import type { Tuning } from "./tuning";

/** A box in Track coordinates, used for collision checks. */
export interface TrackBox {
  /** Distance along the Track where the box starts, in metres. */
  distance: number;
  /** How far it extends along the Track, in metres. */
  depth: number;
  /** Sideways extent across the Track, in metres; positive is right. */
  left: number;
  right: number;
  /** Height range above the Track surface, in metres. */
  bottom: number;
  top: number;
}

/** An Obstacle's box in Track coordinates, resolved from its pattern placement. */
export interface Obstacle extends TrackBox {
  kind: ObstacleKind;
  /** Whether a Boosted Runner has smashed through it this Run. A smashed Obstacle is gone and can no longer cause a Hit. */
  smashed: boolean;
}

/** Turn a Level's pattern placements into Obstacle boxes, in order along the Track. */
export function resolveObstacles(placements: readonly PatternPlacement[], trackWidth: number, tuning: Tuning): Obstacle[] {
  return placements
    .flatMap(({ at, pattern }) => pattern.obstacles.map((spec) => toBox(spec, at + spec.at, trackWidth, tuning)))
    .sort((a, b) => a.distance - b.distance);
}

function toBox(spec: ObstacleSpec, distance: number, trackWidth: number, tuning: Tuning): Obstacle {
  const full = { left: -trackWidth / 2, right: trackWidth / 2 };
  const along = { kind: spec.kind, distance, depth: tuning.obstacleDepth, smashed: false };
  switch (spec.kind) {
    case "barrier":
      return { ...along, ...full, bottom: 0, top: tuning.barrierHeight };
    case "overhead":
      return { ...along, ...full, bottom: tuning.overheadClearance, top: tuning.overheadTop };
    case "block":
      return { ...along, left: spec.offset - spec.width / 2, right: spec.offset + spec.width / 2, bottom: 0, top: tuning.blockHeight };
    case "gap":
      // Nothing to touch, so no height: a Gap causes a Fall, which the Run checks separately.
      return { kind: spec.kind, distance, depth: spec.length, ...full, bottom: 0, top: 0, smashed: false };
  }
}

/** Whether two boxes overlap. Touching edges do not count. */
export function overlaps(a: TrackBox, b: TrackBox): boolean {
  return (
    a.distance < b.distance + b.depth &&
    b.distance < a.distance + a.depth &&
    a.left < b.right &&
    b.left < a.right &&
    a.bottom < b.top &&
    b.bottom < a.top
  );
}
