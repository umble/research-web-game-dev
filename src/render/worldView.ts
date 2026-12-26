import * as THREE from "three";
import type { EdgeSide, ObstacleKind } from "../core/level";
import type { Coin } from "../core/coins";
import type { Obstacle } from "../core/obstacles";
import type { PowerUp } from "../core/powerUps";
import type { RunState } from "../core/run";
import type { Track, TrackPosition } from "../core/track";
import type { Tuning } from "../core/tuning";
import type { CameraTarget } from "./cameraRig";
import { POWER_UP_COLOURS } from "./powerUpColours";

const MARKER_SPACING = 10;
const MARKER_LENGTH = 0.4;
/** How finely the Track mesh follows the curve, in metres. */
const MESH_STEP = 1;
const TRACK_THICKNESS = 0.4;
const SIDE_WALL_HEIGHT = 1.2;
const SIDE_WALL_COLOUR = "#7d93b8";
/** Open Edges get a bright edge line, so the player can see where they could Fall. */
const OPEN_EDGE_COLOUR = "#f4f1e8";
const OPEN_EDGE_LINE_WIDTH = 0.3;
const COIN_COLOUR = "#ffc61a";
/** How fast Coins spin, in radians per second. */
const COIN_SPIN = 3;
const FINISH_LINE_DEPTH = 1.5;
const FINISH_LINE_SQUARE = 0.75;
/** How fast the Runner blinks while invulnerable, in blinks per second. */
const BLINK_RATE = 10;

/** How fast Power-ups spin, in radians per second. */
const POWER_UP_SPIN = 2;
const RUNNER_COLOUR = "#ff7a1a";
const BOOSTED_RUNNER_COLOUR = POWER_UP_COLOURS.boost;

/** Each Obstacle kind has its own colour, so the player can tell from afar what it needs. */
const OBSTACLE_COLOURS: Record<Exclude<ObstacleKind, "gap">, string> = {
  barrier: "#ffd23f",
  overhead: "#9b5de5",
  block: "#e63946",
};

/** What the scene is built from: the Run's Track and everything placed on it. */
export interface WorldLayout {
  readonly track: Track;
  readonly obstacles: readonly Obstacle[];
  readonly coins: readonly Readonly<Coin>[];
  readonly powerUps: readonly Readonly<PowerUp>[];
  readonly finishLine: number;
}

/** What changes as a Run goes: the Runner, and what has been collected or smashed. Laid out like the layout the view was built from. */
export interface WorldFrame {
  readonly state: Readonly<RunState>;
  readonly coins: readonly Readonly<Coin>[];
  readonly obstacles: readonly Readonly<Obstacle>[];
  readonly powerUps: readonly Readonly<PowerUp>[];
}

/** The 3D scene for one Level: Track, Obstacles, Coins, Finish Line and Runner. It only reads Run state and asks the core Track for positions. */
export interface WorldView {
  readonly scene: THREE.Scene;
  /**
   * Show the latest Run state: place the Runner, move pulled Coins, and hide what has been collected or smashed.
   * `frame` must come from a Run of the same Level the view was built from.
   */
  update(frame: WorldFrame, dt: number): void;
  /** Where the camera should follow. */
  readonly cameraTarget: CameraTarget;
  /** Free the GPU resources of the scene, when switching to another Level. The view can't be used after this. */
  dispose(): void;
}

/** How the scene is drawn. */
export interface WorldViewOptions {
  /** Whether the sun casts shadows. The renderer's shadow map must be on to see them. */
  shadows?: boolean;
}

/** How far around the Runner shadows are drawn, in metres. */
const SHADOW_RANGE = 30;
/** Where the sun sits relative to the Runner. */
const SUN_OFFSET = new THREE.Vector3(10, 20, 8);

export function createWorldView(
  { track, obstacles, coins, powerUps, finishLine }: WorldLayout,
  tuning: Tuning,
  { shadows = false }: WorldViewOptions = {},
): WorldView {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#8ec5ff");
  scene.fog = new THREE.Fog("#8ec5ff", 60, 220);

  scene.add(new THREE.HemisphereLight("#ffffff", "#445566", 1.2));
  const sun = new THREE.DirectionalLight("#ffffff", 1.5);
  sun.position.copy(SUN_OFFSET);
  scene.add(sun);
  scene.add(sun.target);
  if (shadows) {
    // The shadow camera covers only the area round the Runner, so the sun follows it (in `update`).
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -SHADOW_RANGE, right: SHADOW_RANGE, top: SHADOW_RANGE, bottom: -SHADOW_RANGE, far: 100 });
    sun.shadow.bias = -0.0005;
  }

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000),
    new THREE.MeshStandardMaterial({ color: "#5f9e5a" }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -3;
  ground.receiveShadow = shadows;
  scene.add(ground);

  const gaps: Range[] = obstacles.filter((o) => o.kind === "gap").map((o) => [o.distance, o.distance + o.depth]);
  const solid = subtractRanges([[0, track.length]], gaps);
  const trackMesh = createTrackMesh(track, solid);
  trackMesh.receiveShadow = shadows;
  scene.add(trackMesh);
  scene.add(createMarkers(track, gaps));
  scene.add(createSideWalls(track));
  scene.add(createOpenEdgeLines(track, solid));
  const obstacleMeshes = obstacles.map((obstacle) => {
    if (obstacle.kind === "gap") return null;
    const mesh = createObstacleMesh(track, obstacle, OBSTACLE_COLOURS[obstacle.kind]);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    scene.add(mesh);
    return mesh;
  });

  scene.add(createFinishLine(track, finishLine));

  const coinGeometry = new THREE.CylinderGeometry(tuning.coinSize / 2, tuning.coinSize / 2, 0.1, 20).rotateX(Math.PI / 2);
  const coinMaterial = new THREE.MeshStandardMaterial({ color: COIN_COLOUR, emissive: COIN_COLOUR, emissiveIntensity: 0.35, roughness: 0.4 });
  const coinMeshes = coins.map((coin) => {
    const mesh = new THREE.Mesh(coinGeometry, coinMaterial);
    mesh.castShadow = shadows;
    mesh.position.copy(toVector(track, coin));
    scene.add(mesh);
    return mesh;
  });
  let coinAngle = 0;
  /** Where each Coin mesh was last placed, so only Coins a Magnet moved are placed again. */
  const shownCoinPositions = coins.map((coin) => ({ ...coin }));

  const powerUpGeometry = new THREE.OctahedronGeometry(tuning.powerUpSize / 2);
  const powerUpMeshes = powerUps.map((powerUp) => {
    const colour = POWER_UP_COLOURS[powerUp.kind];
    const mesh = new THREE.Mesh(
      powerUpGeometry,
      new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.5, roughness: 0.3 }),
    );
    mesh.position.copy(toVector(track, powerUp));
    scene.add(mesh);
    return mesh;
  });
  let powerUpAngle = 0;

  const runner = new THREE.Mesh(
    // Unit height, scaled each frame to the Runner's current body height.
    new THREE.BoxGeometry(tuning.runnerWidth, 1, tuning.runnerWidth),
    new THREE.MeshStandardMaterial({ color: RUNNER_COLOUR }),
  );
  runner.castShadow = shadows;
  scene.add(runner);
  const runnerMaterial = runner.material;
  const runnerColour = new THREE.Color(RUNNER_COLOUR);
  const boostedColour = new THREE.Color(BOOSTED_RUNNER_COLOUR);

  // A see-through bubble around the Runner while a Shield is waiting.
  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(tuning.runnerHeight * 0.75, 24, 16),
    new THREE.MeshStandardMaterial({
      color: POWER_UP_COLOURS.shield,
      emissive: POWER_UP_COLOURS.shield,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
  );
  scene.add(shieldBubble);

  const cameraTarget: CameraTarget = { position: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, -1) };
  const lookTarget = new THREE.Vector3();

  return {
    scene,
    cameraTarget,
    dispose() {
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat()) material.dispose();
      });
    },
    update({ state, coins: runCoins, obstacles: runObstacles, powerUps: runPowerUps }, dt) {
      coinAngle += COIN_SPIN * dt;
      coinMeshes.forEach((mesh, index) => {
        const coin = runCoins[index];
        mesh.visible = !coin?.collected;
        mesh.rotation.y = coinAngle;
        const shown = shownCoinPositions[index];
        if (coin && shown && (coin.distance !== shown.distance || coin.offset !== shown.offset || coin.height !== shown.height)) {
          Object.assign(shown, coin);
          mesh.position.copy(toVector(track, coin));
        }
      });
      obstacleMeshes.forEach((mesh, index) => {
        if (mesh) mesh.visible = !runObstacles[index]?.smashed;
      });
      powerUpAngle += POWER_UP_SPIN * dt;
      powerUpMeshes.forEach((mesh, index) => {
        mesh.visible = !runPowerUps[index]?.collected;
        mesh.rotation.y = powerUpAngle;
      });

      const body = track.toWorld({ ...state, height: state.height + state.bodyHeight / 2 });
      runner.position.set(body.position.x, body.position.y, body.position.z);
      runner.scale.y = state.bodyHeight;
      runner.visible = state.invulnerableFor === 0 || Math.floor(state.invulnerableFor * BLINK_RATE) % 2 === 0;
      runnerMaterial.color.copy(state.boostFor > 0 ? boostedColour : runnerColour);
      shieldBubble.visible = state.shielded;
      shieldBubble.position.copy(runner.position);
      // Face along the Track's level heading, so the Runner stays upright on hills.
      lookTarget.set(body.position.x + body.heading.x, body.position.y, body.position.z + body.heading.z);
      runner.lookAt(lookTarget);

      const feet = track.toWorld({ ...state, height: 0 });
      sun.target.position.set(feet.position.x, feet.position.y, feet.position.z);
      sun.position.copy(sun.target.position).add(SUN_OFFSET);
      cameraTarget.position.set(feet.position.x, feet.position.y, feet.position.z);
      cameraTarget.forward.set(feet.heading.x, feet.heading.y, feet.heading.z);
    },
  };
}

function createObstacleMesh(track: Track, obstacle: Obstacle, color: string): THREE.Mesh {
  const width = obstacle.right - obstacle.left;
  const height = obstacle.top - obstacle.bottom;
  const centre = track.toWorld({
    distance: obstacle.distance + obstacle.depth / 2,
    offset: (obstacle.left + obstacle.right) / 2,
    height: (obstacle.bottom + obstacle.top) / 2,
  });
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, obstacle.depth),
    new THREE.MeshStandardMaterial({ color }),
  );
  mesh.position.set(centre.position.x, centre.position.y, centre.position.z);
  mesh.lookAt(centre.position.x + centre.heading.x, centre.position.y, centre.position.z + centre.heading.z);
  return mesh;
}

/** A chequered strip across the Track at the Finish Line. */
function createFinishLine(track: Track, finishLine: number): THREE.Group {
  const group = new THREE.Group();
  const columns = Math.round(track.width / FINISH_LINE_SQUARE);
  const rows = Math.round(FINISH_LINE_DEPTH / FINISH_LINE_SQUARE);
  const size = track.width / columns;
  const geometry = new THREE.PlaneGeometry(size, FINISH_LINE_SQUARE).rotateX(-Math.PI / 2);
  const materials = ["#ffffff", "#111111"].map((color) => new THREE.MeshStandardMaterial({ color }));
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const position = track.toWorld({
        distance: finishLine + (row + 0.5) * FINISH_LINE_SQUARE,
        offset: -track.width / 2 + (column + 0.5) * size,
        height: 0.02,
      });
      const square = new THREE.Mesh(geometry, materials[(row + column) % 2]);
      square.position.set(position.position.x, position.position.y, position.position.z);
      square.lookAt(position.position.x + position.heading.x, position.position.y, position.position.z + position.heading.z);
      group.add(square);
    }
  }
  return group;
}

function toVector(track: Track, position: TrackPosition): THREE.Vector3 {
  const { x, y, z } = track.toWorld(position).position;
  return new THREE.Vector3(x, y, z);
}

/** A stretch of Track, from one distance to another, in metres. */
type Range = [from: number, to: number];

/** `ranges` with every part covered by `cuts` taken out. */
function subtractRanges(ranges: readonly Range[], cuts: readonly Range[]): Range[] {
  let result = [...ranges];
  for (const [cutFrom, cutTo] of cuts) {
    result = result.flatMap(([from, to]): Range[] => {
      if (cutTo <= from || to <= cutFrom) return [[from, to]];
      return ([[from, cutFrom], [cutTo, to]] as Range[]).filter(([a, b]) => b - a > 1e-6);
    });
  }
  return result;
}

/**
 * Sweep a cross-section along the Track between two distances. `profile` lists the cross-section's
 * points as (offset, height); `faces` joins pairs of profile points into strips along the Track.
 */
function sweep(
  track: Track,
  [from, to]: Range,
  profile: readonly (readonly [number, number])[],
  faces: readonly (readonly [number, number])[],
  out: { positions: number[]; indices: number[] },
): void {
  const steps = Math.max(1, Math.ceil((to - from) / MESH_STEP));
  const first = out.positions.length / 3;
  for (let i = 0; i <= steps; i++) {
    const distance = from + ((to - from) * i) / steps;
    for (const [offset, height] of profile) {
      const v = toVector(track, { distance, offset, height });
      out.positions.push(v.x, v.y, v.z);
    }
  }
  const n = profile.length;
  for (let i = 0; i < steps; i++) {
    const a = first + i * n;
    const b = a + n;
    for (const [p, q] of faces) out.indices.push(a + p, b + p, a + q, a + q, b + p, b + q);
  }
}

/** The Track surface with its sides, drawn only on solid stretches, leaving the Gaps open. */
function createTrackMesh(track: Track, solid: readonly Range[]): THREE.Mesh {
  const half = track.width / 2;
  const profile = [[-half, 0], [half, 0], [half, -TRACK_THICKNESS], [-half, -TRACK_THICKNESS]] as const;
  // Top, right side, left side.
  const faces = [[0, 1], [1, 2], [3, 0]] as const;
  const out = { positions: [], indices: [] };
  for (const range of solid) sweep(track, range, profile, faces, out);
  return meshFrom(out.positions, out.indices, "#5b6170");
}

/** Painted stripes across the Track, so forward motion is easy to see. None over a Gap. */
function createMarkers(track: Track, gaps: readonly Range[]): THREE.Mesh {
  const half = track.width / 2;
  const out = { positions: [], indices: [] };
  for (let d = 0; d + MARKER_LENGTH <= track.length; d += MARKER_SPACING) {
    const stripe: Range = [d, d + MARKER_LENGTH];
    if (subtractRanges([stripe], gaps).length !== 1) continue;
    sweep(track, stripe, [[-half, 0.02], [half, 0.02]], [[0, 1]], out);
  }
  return meshFrom(out.positions, out.indices, "#e8e8e8");
}

function sideOffset(track: Track, side: EdgeSide): number {
  return side === "left" ? -track.width / 2 : track.width / 2;
}

function createSideWalls(track: Track): THREE.Mesh {
  const out = { positions: [], indices: [] };
  for (const side of ["left", "right"] as const) {
    const x = sideOffset(track, side);
    for (const [from, to] of track.walledStretches(side)) {
      const range: Range = [Math.max(0, from), Math.min(track.length, to)];
      if (range[1] > range[0]) sweep(track, range, [[x, -TRACK_THICKNESS], [x, SIDE_WALL_HEIGHT]], [[0, 1]], out);
    }
  }
  return meshFrom(out.positions, out.indices, SIDE_WALL_COLOUR);
}

/** A bright line along every open stretch of Edge. */
function createOpenEdgeLines(track: Track, solid: readonly Range[]): THREE.Mesh {
  const out = { positions: [], indices: [] };
  for (const side of ["left", "right"] as const) {
    const walled = track.walledStretches(side).map(([from, to]): Range => [from, to]);
    const x = sideOffset(track, side);
    const inward = side === "left" ? OPEN_EDGE_LINE_WIDTH : -OPEN_EDGE_LINE_WIDTH;
    for (const range of subtractRanges(solid, walled)) {
      sweep(track, range, [[x, 0.03], [x + inward, 0.03]], [[0, 1]], out);
    }
  }
  return meshFrom(out.positions, out.indices, OPEN_EDGE_COLOUR);
}

function meshFrom(positions: number[], indices: number[], color: string): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide }));
}
