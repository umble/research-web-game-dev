/** Every gameplay tuning number lives here, so they can be adjusted in one place. */
export interface Tuning {
  /** Fixed simulation timestep, in seconds. */
  fixedDt: number;
  /** Sideways speed at full steer, in metres per second. Steering is capped at this. */
  sideSpeed: number;
  /** Width of the Runner's body, in metres. */
  runnerWidth: number;
  /** Height of the Runner's body when running upright, in metres. */
  runnerHeight: number;
  /** Peak height of a jump, in metres. */
  jumpHeight: number;
  /** How long a jump lasts, in seconds. */
  jumpDuration: number;
  /** How long a slide lasts, in seconds. */
  slideDuration: number;
  /** Height of the Runner's body while sliding, in metres. */
  slideBodyHeight: number;
  /** Health the Runner starts each Run with. */
  startingHealth: number;
  /** How long the Runner is invulnerable after a Hit, in seconds. */
  invulnerabilityDuration: number;
  /** How deep every Obstacle is along the Track, in metres. */
  obstacleDepth: number;
  /** Height of a Barrier's top, in metres. Must be below the jump's peak. */
  barrierHeight: number;
  /** Height of the gap under an Overhead, in metres: above a sliding body, below a standing one. */
  overheadClearance: number;
  /** Height of an Overhead's top, in metres. */
  overheadTop: number;
  /** Height of a Block, in metres. Above the jump's peak, so a Block must be steered around. */
  blockHeight: number;
  /** After an Edge Fall, the Runner Respawns this many seconds of running behind where it left the Track. */
  edgeRespawnBackTime: number;
  /** After a Gap Fall, the Runner Respawns this many seconds of running before the Gap. */
  gapRespawnLeadTime: number;
  /** A Respawn point is moved back until it is at least this far before any Obstacle or Gap, in metres. */
  respawnClearance: number;
  /** Size of a Coin's pickup box, in metres. */
  coinSize: number;
  /** Share of a Level's Coins needed for the Coin Star; reaching it exactly counts. */
  coinStarShare: number;
  /** Default height of a Coin's centre above the Track, in metres. */
  coinHeight: number;
  /** Sideways drag, in CSS pixels, before a touch counts as steering. */
  touchDragStartDistance: number;
  /** Sideways drag, in CSS pixels, that gives full steer. */
  touchFullSteerDistance: number;
  /** Vertical distance, in CSS pixels, a flick must cover. */
  touchFlickDistance: number;
  /** Vertical speed, in CSS pixels per second, a flick must reach, measured from the touch's start. */
  touchFlickMinSpeed: number;
  /** Time from the touch's start, in seconds, within which a flick must happen. */
  touchFlickMaxTime: number;
}

export const defaultTuning: Tuning = {
  fixedDt: 1 / 120,
  sideSpeed: 6,
  runnerWidth: 0.8,
  runnerHeight: 1.6,
  jumpHeight: 1.5,
  jumpDuration: 0.7,
  slideDuration: 0.75,
  slideBodyHeight: 0.7,
  startingHealth: 3,
  invulnerabilityDuration: 1.5,
  obstacleDepth: 0.6,
  barrierHeight: 0.7,
  overheadClearance: 1.1,
  overheadTop: 3,
  blockHeight: 2.4,
  edgeRespawnBackTime: 2,
  gapRespawnLeadTime: 1.5,
  respawnClearance: 2,
  coinSize: 0.6,
  coinStarShare: 0.8,
  coinHeight: 1,
  touchDragStartDistance: 12,
  touchFullSteerDistance: 60,
  touchFlickDistance: 40,
  touchFlickMinSpeed: 300,
  touchFlickMaxTime: 0.3,
};
