/** Every gameplay tuning number lives here, so they can be adjusted in one place. */
export interface Tuning {
  /** Fixed simulation timestep, in seconds. */
  fixedDt: number;
  /** Sideways speed at full steer, in metres per second. Steering is capped at this. */
  sideSpeed: number;
  /** Width of the Runner's body, in metres. */
  runnerWidth: number;
}

export const defaultTuning: Tuning = {
  fixedDt: 1 / 120,
  sideSpeed: 6,
  runnerWidth: 0.8,
};
