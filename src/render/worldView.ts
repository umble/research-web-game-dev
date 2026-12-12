import * as THREE from "three";
import type { Level } from "../core/level";
import type { RunState } from "../core/run";
import type { CameraTarget } from "./cameraRig";

const RUNNER_HEIGHT = 1.6;
const RUNNER_WIDTH = 0.8;
const MARKER_SPACING = 10;

/** The 3D scene for one Level: Track and Runner. It only reads Run state. */
export interface WorldView {
  readonly scene: THREE.Scene;
  /** Place the Runner model from the latest Run state. */
  update(state: Readonly<RunState>): void;
  /** Where the camera should follow. */
  readonly cameraTarget: CameraTarget;
}

/**
 * Straight Track for now: distance runs along -Z and offset along +X.
 * Ticket 2 replaces this with the core's Track-to-world conversion.
 */
export function createWorldView(level: Level): WorldView {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#8ec5ff");
  scene.fog = new THREE.Fog("#8ec5ff", 60, 180);

  scene.add(new THREE.HemisphereLight("#ffffff", "#445566", 1.2));
  const sun = new THREE.DirectionalLight("#ffffff", 1.5);
  sun.position.set(5, 10, 4);
  scene.add(sun);

  const { length, width } = level.track;

  const track = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.2, length),
    new THREE.MeshStandardMaterial({ color: "#5b6170" }),
  );
  track.position.set(0, -0.1, -length / 2);
  scene.add(track);

  const markerGeometry = new THREE.BoxGeometry(width, 0.02, 0.4);
  const markerMaterial = new THREE.MeshStandardMaterial({ color: "#e8e8e8" });
  const markers = new THREE.InstancedMesh(markerGeometry, markerMaterial, Math.floor(length / MARKER_SPACING));
  const m = new THREE.Matrix4();
  for (let i = 0; i < markers.count; i++) {
    markers.setMatrixAt(i, m.makeTranslation(0, 0.01, -i * MARKER_SPACING));
  }
  scene.add(markers);

  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(RUNNER_WIDTH, RUNNER_HEIGHT, RUNNER_WIDTH),
    new THREE.MeshStandardMaterial({ color: "#ff7a1a" }),
  );
  scene.add(runner);

  const cameraTarget: CameraTarget = {
    position: new THREE.Vector3(),
    forward: new THREE.Vector3(0, 0, -1),
  };

  return {
    scene,
    cameraTarget,
    update(state) {
      runner.position.set(state.offset, RUNNER_HEIGHT / 2, -state.distance);
      cameraTarget.position.set(state.offset, 0, -state.distance);
    },
  };
}
