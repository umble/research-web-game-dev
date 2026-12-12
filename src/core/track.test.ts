import { describe, expect, it } from "vitest";
import { startRun } from "./run";
import type { Level, Vec3 } from "./level";

function levelThrough(points: Vec3[], width = 6): Level {
  return { id: "test-track", speed: 10, track: { points, width } };
}

function expectVec(actual: Vec3, expected: Vec3, digits = 4) {
  expect(actual.x).toBeCloseTo(expected.x, digits);
  expect(actual.y).toBeCloseTo(expected.y, digits);
  expect(actual.z).toBeCloseTo(expected.z, digits);
}

describe("Track", () => {
  it("places a Track position on a straight Track and faces along it", () => {
    const run = startRun(levelThrough([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -100 }]));

    const pose = run.track.toWorld({ distance: 30, offset: 0, height: 0 });

    expect(run.track.length).toBeCloseTo(100);
    expectVec(pose.position, { x: 0, y: 0, z: -30 });
    expectVec(pose.forward, { x: 0, y: 0, z: -1 });
  });

  it("puts positive offset to the Runner's right and height straight up", () => {
    // Running along +X: the Runner's right is +Z.
    const run = startRun(levelThrough([{ x: 0, y: 0, z: 0 }, { x: 100, y: 0, z: 0 }]));

    const pose = run.track.toWorld({ distance: 10, offset: 2, height: 1.5 });

    expectVec(pose.position, { x: 10, y: 1.5, z: 2 });
  });

  it("does not bank on hills: sideways offset stays level and height stays world-up", () => {
    // Climbing 30 m over 40 m of ground while running along -Z.
    const run = startRun(levelThrough([{ x: 0, y: 0, z: 0 }, { x: 0, y: 30, z: -40 }]));

    const centre = run.track.toWorld({ distance: 25, offset: 0, height: 0 });
    const aside = run.track.toWorld({ distance: 25, offset: 3, height: 2 });

    expectVec(centre.position, { x: 0, y: 15, z: -20 });
    expectVec(centre.forward, { x: 0, y: 0.6, z: -0.8 });
    expectVec(aside.position, { x: 3, y: 17, z: -20 });
  });

  it("gives a level heading on hills, so the Runner can stay upright", () => {
    const run = startRun(levelThrough([{ x: 0, y: 0, z: 0 }, { x: 0, y: 30, z: -40 }]));

    expectVec(run.track.toWorld({ distance: 25, offset: 0, height: 0 }).heading, { x: 0, y: 0, z: -1 });
  });

  it("knows its own width", () => {
    expect(startRun(levelThrough([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -10 }], 7)).track.width).toBe(7);
  });

  it("bends smoothly through every control point, with no sharp corners", () => {
    const corner = { x: 0, y: 0, z: -50 };
    const run = startRun(levelThrough([{ x: 0, y: 0, z: 0 }, corner, { x: 50, y: 0, z: -50 }]));

    let closestToCorner = Infinity;
    let sharpestTurnDegrees = 0;
    let previous = run.track.toWorld({ distance: 0, offset: 0, height: 0 });
    for (let d = 0.5; d <= run.track.length; d += 0.5) {
      const pose = run.track.toWorld({ distance: d, offset: 0, height: 0 });
      const dot = pose.forward.x * previous.forward.x + pose.forward.y * previous.forward.y + pose.forward.z * previous.forward.z;
      sharpestTurnDegrees = Math.max(sharpestTurnDegrees, (Math.acos(Math.min(1, dot)) * 180) / Math.PI);
      closestToCorner = Math.min(
        closestToCorner,
        Math.hypot(pose.position.x - corner.x, pose.position.y - corner.y, pose.position.z - corner.z),
      );
      previous = pose;
    }

    expect(closestToCorner).toBeLessThan(0.1);
    expect(sharpestTurnDegrees).toBeLessThan(5);
  });

  it("keeps the Runner's world speed equal to the Level's speed on curves and hills", () => {
    const run = startRun(
      levelThrough([
        { x: 0, y: 0, z: 0 },
        { x: 20, y: 4, z: -40 },
        { x: -10, y: 10, z: -80 },
        { x: 15, y: 2, z: -120 },
        { x: 0, y: 0, z: -160 },
      ]),
    );
    const frame = 1 / 60;
    const worldOf = () => run.track.toWorld(run.state).position;

    let previous = worldOf();
    let slowest = Infinity;
    let fastest = 0;
    for (let i = 0; i < 600; i++) {
      run.step(frame, { steer: 0 });
      const now = worldOf();
      const speed = Math.hypot(now.x - previous.x, now.y - previous.y, now.z - previous.z) / frame;
      slowest = Math.min(slowest, speed);
      fastest = Math.max(fastest, speed);
      previous = now;
    }

    expect(slowest).toBeGreaterThan(10 * 0.98);
    expect(fastest).toBeLessThan(10 * 1.02);
  });

  it("lists where each Edge is walled, merging overlapping Side Walls, so open Edges can be drawn", () => {
    const run = startRun({
      id: "test-walls",
      speed: 10,
      track: {
        points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -100 }],
        width: 6,
        sideWalls: [
          { side: "both", from: 0, to: 30 },
          { side: "left", from: 20, to: 50 },
          { side: "right", from: 70, to: 90 },
        ],
      },
    });

    expect(run.track.walledStretches("left")).toEqual([[0, 50]]);
    expect(run.track.walledStretches("right")).toEqual([[0, 30], [70, 90]]);
  });
});
