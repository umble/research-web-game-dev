/** A Level: a Track of fixed length that the Runner runs along at a constant speed. */
export interface Level {
  id: string;
  /** Forward speed of the Runner, in metres per second. */
  speed: number;
  track: TrackDefinition;
}

export interface TrackDefinition {
  /** Length of the Track, in metres. */
  length: number;
  /** Width of the Track, in metres. */
  width: number;
}
