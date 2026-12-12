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
};
