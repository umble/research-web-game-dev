import * as THREE from "three";
import type { ObstacleKind } from "../core/level";
import type { Obstacle } from "../core/obstacles";
import type { RunState } from "../core/run";
import type { Track, TrackPosition } from "../core/track";
import type { Tuning } from "../core/tuning";
import type { CameraTarget } from "./cameraRig";

const MARKER_SPACING = 10;
const MARKER_LENGTH = 0.4;
/** How finely the Track mesh follows the curve, in metres. */
const MESH_STEP = 1;
const TRACK_THICKNESS = 0.4;
/** How fast the Runner blinks while invulnerable, in blinks per second. */
const BLINK_RATE = 10;

/** Each Obstacle kind has its own colour, so the player can tell from afar what it needs. */
const OBSTACLE_COLOURS: Record<ObstacleKind, string> = {
  barrier: "#ffd23f",
  overhead: "#9b5de5",
  block: "#e63946",
};

/** The 3D scene for one Level: Track, Obstacles and Runner. It only reads Run state and asks the core Track for positions. */
export interface WorldView {
  readonly scene: THREE.Scene;
  /** Place the Runner model from the latest Run state. */
  update(state: Readonly<RunState>): void;
  /** Where the camera should follow. */
  readonly cameraTarget: CameraTarget;
}

export function createWorldView(track: Track, obstacles: readonly Obstacle[], tuning: Tuning): WorldView {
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

  scene.add(createTrackMesh(track));
  scene.add(createMarkers(track));
  for (const obstacle of obstacles) scene.add(createObstacleMesh(track, obstacle));

  const runner = new THREE.Mesh(
    // Unit height, scaled each frame to the Runner's current body height.
    new THREE.BoxGeometry(tuning.runnerWidth, 1, tuning.runnerWidth),
    new THREE.MeshStandardMaterial({ color: "#ff7a1a" }),
  );
  scene.add(runner);

  const cameraTarget: CameraTarget = { position: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, -1) };
  const lookTarget = new THREE.Vector3();

  return {
    scene,
    cameraTarget,
    update(state) {
      const body = track.toWorld({ ...state, height: state.height + state.bodyHeight / 2 });
      runner.position.set(body.position.x, body.position.y, body.position.z);
      runner.scale.y = state.bodyHeight;
      runner.visible = state.invulnerableFor === 0 || Math.floor(state.invulnerableFor * BLINK_RATE) % 2 === 0;
      // Face along the Track's level heading, so the Runner stays upright on hills.
      lookTarget.set(body.position.x + body.heading.x, body.position.y, body.position.z + body.heading.z);
      runner.lookAt(lookTarget);

      const feet = track.toWorld({ ...state, height: 0 });
      cameraTarget.position.set(feet.position.x, feet.position.y, feet.position.z);
      cameraTarget.forward.set(feet.heading.x, feet.heading.y, feet.heading.z);
    },
  };
}

function createObstacleMesh(track: Track, obstacle: Obstacle): THREE.Mesh {
  const width = obstacle.right - obstacle.left;
  const height = obstacle.top - obstacle.bottom;
  const centre = track.toWorld({
    distance: obstacle.distance + obstacle.depth / 2,
    offset: (obstacle.left + obstacle.right) / 2,
    height: (obstacle.bottom + obstacle.top) / 2,
  });
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, obstacle.depth),
    new THREE.MeshStandardMaterial({ color: OBSTACLE_COLOURS[obstacle.kind] }),
  );
  mesh.position.set(centre.position.x, centre.position.y, centre.position.z);
  mesh.lookAt(centre.position.x + centre.heading.x, centre.position.y, centre.position.z + centre.heading.z);
  return mesh;
}

function toVector(track: Track, position: TrackPosition): THREE.Vector3 {
  const { x, y, z } = track.toWorld(position).position;
  return new THREE.Vector3(x, y, z);
}

/** A ribbon following the Track's curve, with sides so it reads as solid. */
function createTrackMesh(track: Track): THREE.Mesh {
  const half = track.width / 2;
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
  return meshFrom(positions, indices, "#5b6170");
}

/** Painted stripes across the Track, so forward motion is easy to see. */
function createMarkers(track: Track): THREE.Mesh {
  const half = track.width / 2;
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
  return meshFrom(positions, indices, "#e8e8e8");
}

function meshFrom(positions: number[], indices: number[], color: string): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide }));
}
