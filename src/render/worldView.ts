import * as THREE from "three";
import type { RunState } from "../core/run";
import type { Track, TrackPosition } from "../core/track";
import type { Tuning } from "../core/tuning";
import type { CameraTarget } from "./cameraRig";

const RUNNER_HEIGHT = 1.6;
const MARKER_SPACING = 10;
const MARKER_LENGTH = 0.4;
/** How finely the Track mesh follows the curve, in metres. */
const MESH_STEP = 1;
const TRACK_THICKNESS = 0.4;

/** The 3D scene for one Level: Track and Runner. It only reads Run state and asks the core Track for positions. */
export interface WorldView {
  readonly scene: THREE.Scene;
  /** Place the Runner model from the latest Run state. */
  update(state: Readonly<RunState>): void;
  /** Where the camera should follow. */
  readonly cameraTarget: CameraTarget;
}

export function createWorldView(track: Track, trackWidth: number, tuning: Tuning): WorldView {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#8ec5ff");
  scene.fog = new THREE.Fog("#8ec5ff", 60, 220);

  scene.add(new THREE.HemisphereLight("#ffffff", "#445566", 1.2));
  const sun = new THREE.DirectionalLight("#ffffff", 1.5);
  sun.position.set(5, 10, 4);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000),
    new THREE.MeshStandardMaterial({ color: "#5f9e5a" }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -3;
  scene.add(ground);

  scene.add(createTrackMesh(track, trackWidth));
  scene.add(createMarkers(track, trackWidth));

  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(tuning.runnerWidth, RUNNER_HEIGHT, tuning.runnerWidth),
    new THREE.MeshStandardMaterial({ color: "#ff7a1a" }),
  );
  scene.add(runner);

  const cameraTarget: CameraTarget = { position: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, -1) };
  const lookTarget = new THREE.Vector3();

  return {
    scene,
    cameraTarget,
    update(state) {
      const body = track.toWorld({ ...state, height: state.height + RUNNER_HEIGHT / 2 });
      runner.position.set(body.position.x, body.position.y, body.position.z);
      // Face along the Track, staying upright on hills.
      lookTarget.set(body.position.x + body.forward.x, body.position.y, body.position.z + body.forward.z);
      runner.lookAt(lookTarget);

      const feet = track.toWorld({ ...state, height: 0 });
      cameraTarget.position.set(feet.position.x, feet.position.y, feet.position.z);
      cameraTarget.forward.set(feet.forward.x, feet.forward.y, feet.forward.z);
    },
  };
}

function toVector(track: Track, position: TrackPosition): THREE.Vector3 {
  const { x, y, z } = track.toWorld(position).position;
  return new THREE.Vector3(x, y, z);
}

/** A ribbon following the Track's curve, with sides so it reads as a solid road. */
function createTrackMesh(track: Track, width: number): THREE.Mesh {
  const half = width / 2;
  const positions: number[] = [];
  const indices: number[] = [];
  const steps = Math.ceil(track.length / MESH_STEP);
  // Four vertices per cross-section: top-left, top-right, bottom-right, bottom-left.
  for (let i = 0; i <= steps; i++) {
    const distance = Math.min(i * MESH_STEP, track.length);
    for (const [offset, height] of [[-half, 0], [half, 0], [half, -TRACK_THICKNESS], [-half, -TRACK_THICKNESS]] as const) {
      const v = toVector(track, { distance, offset, height });
      positions.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 4;
    const b = a + 4;
    // Top, right side, left side.
    for (const [p, q] of [[0, 1], [1, 2], [3, 0]] as const) {
      indices.push(a + p, b + p, a + q, a + q, b + p, b + q);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: "#5b6170", side: THREE.DoubleSide }));
}

/** Painted stripes across the Track, so forward motion is easy to see. */
function createMarkers(track: Track, width: number): THREE.Mesh {
  const half = width / 2;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let d = 0, n = 0; d + MARKER_LENGTH <= track.length; d += MARKER_SPACING, n++) {
    for (const [offset, distance] of [[-half, d], [half, d], [half, d + MARKER_LENGTH], [-half, d + MARKER_LENGTH]] as const) {
      const v = toVector(track, { distance, offset, height: 0.02 });
      positions.push(v.x, v.y, v.z);
    }
    const a = n * 4;
    indices.push(a, a + 2, a + 1, a, a + 3, a + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: "#e8e8e8", side: THREE.DoubleSide }));
}
