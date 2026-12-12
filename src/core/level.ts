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
}

export interface TrackDefinition {
  /** Control points the Track's centre line passes through, in running order. At least two. */
  points: Vec3[];
  /** Width of the Track, in metres. */
  width: number;
}
