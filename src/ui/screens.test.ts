import { describe, expect, it } from "vitest";
import type { RunResult } from "../core/run";
import { initialScreen, transition, type Screen, type ScreenEvent } from "./screens";

const result: RunResult = { coinsCollected: 5, coinsTotal: 10, healthLost: 1, stars: 1 };
const playing: Screen = { name: "playing", levelId: "one" };
const paused: Screen = { name: "paused", levelId: "one" };
const failed: Screen = { name: "failed", levelId: "one" };
const resultsWithNext: Screen = { name: "results", levelId: "one", result, next: "two" };
const resultsLast: Screen = { name: "results", levelId: "one", result };

function after(screen: Screen, ...events: ScreenEvent[]): Screen {
  return events.reduce(transition, screen);
}

describe("screen state machine", () => {
  it("starts on the main menu", () => {
    expect(initialScreen).toEqual({ name: "menu" });
  });

  it("Play on the menu starts the given Level", () => {
    expect(after(initialScreen, { type: "play", levelId: "two" })).toEqual({ name: "playing", levelId: "two" });
  });

  it("goes to Settings from the menu and back", () => {
    expect(after(initialScreen, { type: "openSettings" })).toEqual({ name: "settings" });
    expect(after(initialScreen, { type: "openSettings" }, { type: "back" })).toEqual({ name: "menu" });
  });

  it("Esc pauses a Run and Esc again resumes it", () => {
    expect(after(playing, { type: "togglePause" })).toEqual(paused);
    expect(after(playing, { type: "togglePause" }, { type: "togglePause" })).toEqual(playing);
  });

  it("resumes from the pause screen", () => {
    expect(after(paused, { type: "resume" })).toEqual(playing);
  });

  it.each([paused, failed, resultsWithNext])("quits to the menu from $name", (screen) => {
    expect(after(screen, { type: "quit" })).toEqual({ name: "menu" });
  });

  it("shows the failed screen when the Run fails", () => {
    expect(after(playing, { type: "runFailed" })).toEqual(failed);
  });

  it("shows the results screen, with the next Level when it is unlocked, when the Run finishes", () => {
    expect(after(playing, { type: "runFinished", result, next: "two" })).toEqual(resultsWithNext);
    expect(after(playing, { type: "runFinished", result })).toEqual(resultsLast);
  });

  it.each([failed, resultsWithNext])("retries the same Level from $name", (screen) => {
    expect(after(screen, { type: "retry" })).toEqual(playing);
  });

  it("Next starts the next Level", () => {
    expect(after(resultsWithNext, { type: "next" })).toEqual({ name: "playing", levelId: "two" });
  });

  it("Next does nothing when there is no next Level", () => {
    expect(after(resultsLast, { type: "next" })).toBe(resultsLast);
  });

  it.each<[Screen, ScreenEvent]>([
    [initialScreen, { type: "togglePause" }],
    [initialScreen, { type: "retry" }],
    [{ name: "settings" }, { type: "play", levelId: "one" }],
    [playing, { type: "play", levelId: "two" }],
    [playing, { type: "quit" }],
    [paused, { type: "runFailed" }],
    [paused, { type: "runFinished", result }],
    [failed, { type: "togglePause" }],
    [resultsWithNext, { type: "togglePause" }],
  ])("ignores events that don't apply: %j then %j", (screen, event) => {
    expect(transition(screen, event)).toBe(screen);
  });
});
