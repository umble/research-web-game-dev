/** A point or direction in world space, in metres. Y is up. */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** A Level: a Track that the Runner runs along at a constant speed. */
export interface Level {
  id: string;
  /** Forward speed of the Runner, in metres per second. */
  speed: number;
  track: TrackDefinition;
  /** Distance along the Track of the Finish Line, in metres. Defaults to the end of the Track. */
  finishLine?: number;
  /** Obstacle Patterns placed along the Track. */
  patterns?: PatternPlacement[];
}

export interface TrackDefinition {
  /** Control points the Track's centre line passes through, in running order. At least two. */
  points: Vec3[];
  /** Width of the Track, in metres. */
  width: number;
  /** Stretches of Edge with a Side Wall. Any Edge not covered by one is open. */
  sideWalls?: SideWall[];
}

/** Which Edge of the Track, looking in the direction of running. */
export type EdgeSide = "left" | "right";

/** A Side Wall along one or both Edges, over a stretch of Track. */
export interface SideWall {
  side: EdgeSide | "both";
  /** Distance along the Track where the wall starts, in metres. */
  from: number;
  /** Distance along the Track where the wall ends, in metres. */
  to: number;
}

/** One Obstacle in an Obstacle Pattern, positioned relative to where the pattern starts. */
export type ObstacleSpec =
  /** Low and full-width: jump over it. */
  | { kind: "barrier"; at: number }
  /** High and full-width: slide under it. */
  | { kind: "overhead"; at: number }
  /** Partial-width: steer around it. `offset` is its centre across the Track; positive is right. */
  | { kind: "block"; at: number; offset: number; width: number }
  /** A Gap across the whole Track, `length` metres long: jump across it. */
  | { kind: "gap"; at: number; length: number };

export type ObstacleKind = ObstacleSpec["kind"];

/** A hand-designed group of Obstacles, always possible to get through, placed along a Track as a unit. */
export interface ObstaclePattern {
  id: string;
  obstacles: ObstacleSpec[];
  /** Coins placed with the Obstacles, positioned the same way. */
  coins?: CoinSpec[];
  /** Power-ups placed with the Obstacles, positioned the same way. */
  powerUps?: PowerUpSpec[];
}

/** The four Power-up kinds. */
export type PowerUpKind = "shield" | "heal" | "magnet" | "boost";

/** One Power-up in an Obstacle Pattern, positioned relative to where the pattern starts. */
export interface PowerUpSpec {
  kind: PowerUpKind;
  /** Distance from the start of the pattern, in metres. */
  at: number;
  /** Sideways position across the Track, in metres; positive is right. */
  offset: number;
  /** Height of the Power-up's centre above the Track, in metres. Defaults to the tuning's Power-up height. */
  height?: number;
}

/** One Coin in an Obstacle Pattern, positioned relative to where the pattern starts. */
export interface CoinSpec {
  /** Distance from the start of the pattern, in metres. */
  at: number;
  /** Sideways position across the Track, in metres; positive is right. */
  offset: number;
  /** Height of the Coin's centre above the Track, in metres. Defaults to the tuning's Coin height. */
  height?: number;
}

/** An Obstacle Pattern placed at a distance along a Level's Track. */
export interface PatternPlacement {
  /** Distance along the Track where the pattern starts, in metres. */
  at: number;
  pattern: ObstaclePattern;
}
