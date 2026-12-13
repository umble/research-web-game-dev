import { describe, expect, it } from "vitest";
import { defaultTuning } from "../core/tuning";
import { noTouch, takeTouchInput, touchEnd, touchMove, touchStart, type TouchPoint, type TouchState } from "./touch";

/** Thresholds picked for round numbers in these tests. */
const tuning = {
  ...defaultTuning,
  touchDragStartDistance: 10,
  touchFullSteerDistance: 50,
  touchFlickDistance: 40,
  touchFlickMinSpeed: 400,
  touchFlickMaxTime: 0.25,
};

const at = (x: number, y: number, time: number): TouchPoint => ({ x, y, time });

/** Put a finger down at (100, 300) at time 0, then move it through `points`. */
function gesture(...points: TouchPoint[]): TouchState {
  return points.reduce((touch, point) => touchMove(touch, point, tuning), touchStart(noTouch, at(100, 300, 0)));
}

const inputOf = (touch: TouchState) => takeTouchInput(touch).input;

describe("touch steering", () => {
  it("does not steer with no finger down", () => {
    expect(inputOf(noTouch)).toEqual({ steer: 0 });
  });

  it("steers in proportion to how far the finger has dragged sideways", () => {
    expect(inputOf(gesture(at(125, 302, 0.2))).steer).toBeCloseTo(0.5);
    expect(inputOf(gesture(at(80, 298, 0.2))).steer).toBeCloseTo(-0.4);
  });

  it("caps steering at full once the drag passes the full-steer distance", () => {
    expect(inputOf(gesture(at(400, 300, 0.3))).steer).toBe(1);
    expect(inputOf(gesture(at(-200, 300, 0.3))).steer).toBe(-1);
  });

  it("follows the finger back and forth during one drag", () => {
    expect(inputOf(gesture(at(130, 300, 0.1), at(90, 300, 0.4))).steer).toBeCloseTo(-0.2);
  });

  it("gives full steer at exactly the full-steer distance", () => {
    expect(inputOf(gesture(at(150, 300, 0.2))).steer).toBe(1);
  });

  it("ignores sideways movement below the drag start distance", () => {
    expect(inputOf(gesture(at(109, 300, 0.2))).steer).toBe(0);
  });

  it("counts a drag of exactly the drag start distance", () => {
    expect(inputOf(gesture(at(110, 300, 0.2))).steer).toBeCloseTo(0.2);
  });

  it("stops steering when the finger lifts", () => {
    const touch = touchEnd(gesture(at(150, 300, 0.2)), at(150, 300, 0.3), tuning);
    expect(inputOf(touch).steer).toBe(0);
  });
});

describe("touch flicks", () => {
  it("jumps on a quick upward flick and slides on a quick downward one", () => {
    expect(inputOf(gesture(at(100, 250, 0.1))).move).toBe("jump");
    expect(inputOf(gesture(at(100, 350, 0.1))).move).toBe("slide");
  });

  it("fires the Move once, however far the finger goes on", () => {
    const flicked = takeTouchInput(gesture(at(100, 250, 0.1))).touch;
    expect(inputOf(touchMove(flicked, at(100, 150, 0.15), tuning)).move).toBeUndefined();
  });

  it("recognises a flick seen only when the finger lifts", () => {
    const touch = touchEnd(gesture(at(100, 290, 0.02)), at(100, 250, 0.1), tuning);
    expect(inputOf(touch).move).toBe("jump");
  });

  it("counts a flick of exactly the flick distance", () => {
    expect(inputOf(gesture(at(100, 260, 0.1))).move).toBe("jump");
  });

  it("does not flick below the flick distance", () => {
    expect(inputOf(gesture(at(100, 261, 0.05))).move).toBeUndefined();
  });

  it("does not flick when the finger moves too slowly", () => {
    // 40 px in 0.2 s is 200 px/s, under the 400 px/s minimum.
    expect(inputOf(gesture(at(100, 260, 0.2))).move).toBeUndefined();
  });

  it("counts a flick of exactly the minimum speed", () => {
    expect(inputOf(gesture(at(100, 220, 0.2))).move).toBe("jump"); // 80 px in 0.2 s = 400 px/s
  });

  it("does not flick just under the minimum speed", () => {
    expect(inputOf(gesture(at(100, 221, 0.2))).move).toBeUndefined(); // 79 px in 0.2 s
  });

  it("counts a flick at exactly the flick time", () => {
    expect(inputOf(gesture(at(100, 150, 0.25))).move).toBe("jump");
  });

  it("does not flick after the flick time is up, even at speed", () => {
    // A pause, then a swipe: 150 px by 0.3 s is 500 px/s, fast enough, but too late.
    expect(inputOf(gesture(at(100, 295, 0.2), at(100, 150, 0.3))).move).toBeUndefined();
  });

  it("does not steer during a flick", () => {
    expect(inputOf(gesture(at(115, 250, 0.1)))).toEqual({ steer: 0, move: "jump" });
  });
});

describe("telling flicks from drags", () => {
  it("treats a mostly sideways movement as a drag, not a flick", () => {
    expect(inputOf(gesture(at(160, 255, 0.1)))).toEqual({ steer: 1 });
  });

  it("treats a mostly vertical movement as a flick, not a drag", () => {
    expect(inputOf(gesture(at(130, 255, 0.1)))).toEqual({ steer: 0, move: "jump" });
  });

  it("treats an exactly diagonal movement as a drag", () => {
    expect(inputOf(gesture(at(150, 250, 0.1)))).toEqual({ steer: 1 });
  });

  it("starts steering after a slow vertical drift once the flick time is up", () => {
    // Drifting 30 px down too slowly to flick, then sideways by less than that drift.
    const touch = gesture(at(100, 330, 0.4), at(120, 330, 0.5));
    expect(inputOf(touch).steer).toBeCloseTo(0.4);
  });

  it("does not flick once the finger is dragging", () => {
    const touch = gesture(at(130, 300, 0.05), at(130, 240, 0.1));
    expect(inputOf(touch)).toEqual({ steer: 0.6 });
  });

  it("does not flick when a drag ends with the finger lifting away vertically", () => {
    const touch = touchEnd(gesture(at(115, 300, 0.03)), at(115, 240, 0.1), tuning);
    expect(inputOf(touch).move).toBeUndefined();
  });

  it("does not drag once the finger has flicked", () => {
    const touch = gesture(at(100, 250, 0.1), at(160, 250, 0.2));
    expect(inputOf(touch)).toEqual({ steer: 0, move: "jump" });
  });

  it("starts a fresh gesture with each new touch", () => {
    const lifted = touchEnd(takeTouchInput(gesture(at(100, 250, 0.1))).touch, at(100, 250, 0.12), tuning);
    const again = touchMove(touchStart(lifted, at(100, 300, 1)), at(100, 350, 1.1), tuning);
    expect(inputOf(again).move).toBe("slide");
  });
});
