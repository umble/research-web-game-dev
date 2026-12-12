import type { EdgeSide, SideWall, TrackDefinition, Vec3 } from "./level";

/** A position on the Track, in Track coordinates. */
export interface TrackPosition {
  /** Distance along the Track's centre line, in metres. */
  distance: number;
  /** Sideways offset from the centre line, in metres; positive is right. */
  offset: number;
  /** Height above the Track surface, in metres. */
  height: number;
}

/** A world position and the direction of travel there. */
export interface WorldPose {
  position: Vec3;
  /** Unit vector along the Track in the direction of running, including slope. */
  forward: Vec3;
  /** Level unit vector in the direction of running: `forward` without the slope. */
  heading: Vec3;
}

export interface Track {
  /** Length of the Track's centre line, in metres. */
  readonly length: number;
  /** Width of the Track, in metres. */
  readonly width: number;
  /** Stretches of Edge with a Side Wall; every other Edge is open. */
  readonly sideWalls: readonly SideWall[];
  /** The stretches of that Edge with a Side Wall, as sorted, non-overlapping [from, to] pairs. */
  walledStretches(side: EdgeSide): readonly (readonly [number, number])[];
  /** Whether that Edge has a Side Wall at this distance. */
  hasSideWall(side: EdgeSide, distance: number): boolean;
  /** Convert a Track position into a world position and heading. */
  toWorld(position: TrackPosition): WorldPose;
}

interface Sample {
  distance: number;
  point: Vec3;
  /** Unit direction of travel at this sample. */
  forward: Vec3;
}

/** Roughly how far apart curve samples are, in metres. Smaller is smoother but uses more memory. */
const SAMPLE_SPACING = 0.5;

export function createTrack(definition: TrackDefinition): Track {
  const samples = sampleByDistance(definition.points);
  const length = samples[samples.length - 1]!.distance;

  const sideWalls = definition.sideWalls ?? [];
  const walled = { left: mergedWallStretches(sideWalls, "left"), right: mergedWallStretches(sideWalls, "right") };

  return {
    length,
    width: definition.width,
    sideWalls,
    walledStretches: (side) => walled[side],
    hasSideWall(side, distance) {
      return walled[side].some(([from, to]) => from <= distance && distance <= to);
    },
    toWorld({ distance, offset, height }) {
      const i = segmentIndexAt(samples, distance);
      const a = samples[i]!;
      const b = samples[i + 1]!;
      const t = (distance - a.distance) / (b.distance - a.distance);
      const centre = lerp(a.point, b.point, t);
      const forward = normalize(lerp(a.forward, b.forward, t));
      // No banking: "right" is always level, and height is always world-up.
      const right = normalize(cross(forward, WORLD_UP));
      const position = {
        x: centre.x + right.x * offset,
        y: centre.y + right.y * offset + height,
        z: centre.z + right.z * offset,
      };
      return { position, forward, heading: cross(WORLD_UP, right) };
    },
  };
}

/**
 * Sample a smooth centripetal Catmull-Rom curve through the control points, then measure the
 * distance along it so Track positions can be looked up by distance.
 */
function sampleByDistance(points: Vec3[]): Sample[] {
  if (points.length < 2) throw new Error("A Track needs at least two points");
  const first = points[0]!;
  const last = points[points.length - 1]!;
  // Phantom points extend the ends straight, so the curve starts and ends along its first and last segment.
  const padded = [sub(scale(first, 2), points[1]!), ...points, sub(scale(last, 2), points[points.length - 2]!)];

  const curve: Vec3[] = [first];
  for (let i = 1; i < padded.length - 2; i++) {
    const [p0, p1, p2, p3] = [padded[i - 1]!, padded[i]!, padded[i + 1]!, padded[i + 2]!];
    const steps = Math.max(8, Math.ceil(len(sub(p2, p1)) / SAMPLE_SPACING));
    for (let step = 1; step <= steps; step++) curve.push(catmullRom(p0, p1, p2, p3, step / steps));
  }

  const samples: Sample[] = [];
  let distance = 0;
  for (let i = 0; i < curve.length; i++) {
    if (i > 0) distance += len(sub(curve[i]!, curve[i - 1]!));
    const before = curve[Math.max(0, i - 1)]!;
    const after = curve[Math.min(curve.length - 1, i + 1)]!;
    samples.push({ distance, point: curve[i]!, forward: normalize(sub(after, before)) });
  }
  return samples;
}

/** Centripetal Catmull-Rom point between p1 (t=0) and p2 (t=1); avoids loops and cusps. */
function catmullRom(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: number): Vec3 {
  const knot = (a: Vec3, b: Vec3) => Math.max(Math.sqrt(len(sub(b, a))), 1e-6);
  const t1 = knot(p0, p1);
  const t2 = t1 + knot(p1, p2);
  const t3 = t2 + knot(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const mix = (a: Vec3, b: Vec3, ta: number, tb: number) => lerp(a, b, (u - ta) / (tb - ta));
  const a1 = mix(p0, p1, 0, t1);
  const a2 = mix(p1, p2, t1, t2);
  const a3 = mix(p2, p3, t2, t3);
  const b1 = mix(a1, a2, 0, t2);
  const b2 = mix(a2, a3, t1, t3);
  return mix(b1, b2, t1, t2);
}

function mergedWallStretches(walls: readonly SideWall[], side: EdgeSide): [number, number][] {
  const stretches = walls
    .filter((wall) => wall.side === side || wall.side === "both")
    .map((wall): [number, number] => [wall.from, wall.to])
    .sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const [from, to] of stretches) {
    const last = merged[merged.length - 1];
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else merged.push([from, to]);
  }
  return merged;
}

/** Index of the sample that starts the segment containing `distance`; clamps to the end segments. */
function segmentIndexAt(samples: Sample[], distance: number): number {
  let lo = 0;
  let hi = samples.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid]!.distance <= distance) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

const WORLD_UP: Vec3 = { x: 0, y: 1, z: 0 };

function cross(a: Vec3, b: Vec3): Vec3 {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}
function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
function scale(v: Vec3, k: number): Vec3 {
  return { x: v.x * k, y: v.y * k, z: v.z * k };
}
function len(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}
function normalize(v: Vec3): Vec3 {
  const l = len(v) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}
function lerp(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}
