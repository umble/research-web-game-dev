import * as THREE from "three";

/** Where the camera should look: the Runner's world position and the direction it is running. */
export interface CameraTarget {
  position: THREE.Vector3;
  forward: THREE.Vector3;
}

/** A swappable camera behaviour. Each Level may use a different rig. */
export interface CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  /** Move the camera towards its goal for this frame. */
  update(target: CameraTarget, dt: number): void;
  /** Jump straight to the goal, without smoothing. */
  snap(target: CameraTarget): void;
}

export interface ChaseCameraOptions {
  /** How far behind the Runner the camera sits, in metres. */
  distance: number;
  /** How far above the Runner the camera sits, in metres. */
  height: number;
  /** How far ahead of the Runner the camera looks, in metres. */
  lookAhead: number;
  /** Higher is snappier; roughly 1/seconds to close most of the gap. */
  stiffness: number;
}

const defaultChase: ChaseCameraOptions = { distance: 7, height: 3.5, lookAhead: 6, stiffness: 8 };

/** Third-person camera behind and slightly above the Runner, smoothed. */
export function createChaseCamera(aspect: number, options: Partial<ChaseCameraOptions> = {}): CameraRig {
  const o = { ...defaultChase, ...options };
  const camera = new THREE.PerspectiveCamera(65, aspect, 0.1, 500);
  const lookAt = new THREE.Vector3();
  const goalPosition = new THREE.Vector3();
  const goalLookAt = new THREE.Vector3();

  function computeGoal(target: CameraTarget): void {
    goalPosition.copy(target.position).addScaledVector(target.forward, -o.distance).setY(target.position.y + o.height);
    goalLookAt.copy(target.position).addScaledVector(target.forward, o.lookAhead).setY(target.position.y + 1);
  }

  return {
    camera,
    update(target, dt) {
      computeGoal(target);
      const t = 1 - Math.exp(-o.stiffness * dt);
      camera.position.lerp(goalPosition, t);
      lookAt.lerp(goalLookAt, t);
      camera.lookAt(lookAt);
    },
    snap(target) {
      computeGoal(target);
      camera.position.copy(goalPosition);
      lookAt.copy(goalLookAt);
      camera.lookAt(lookAt);
    },
  };
}
