import type { RunResult } from "../core/run";

/** Which screen is showing. Every screen but the menu and Settings belongs to a Run of one Level. */
export type Screen =
  | { name: "menu" }
  | { name: "settings" }
  | { name: "playing"; levelId: string }
  | { name: "paused"; levelId: string }
  | { name: "failed"; levelId: string }
  /** A finished Run; `next` is the next Level when it is unlocked. */
  | { name: "results"; levelId: string; result: RunResult; next?: string };

export type ScreenName = Screen["name"];

/** Something the player did, or something that happened in the Run. */
export type ScreenEvent =
  | { type: "play"; levelId: string }
  | { type: "openSettings" }
  | { type: "back" }
  /** Esc: pause a running Run, or resume a paused one. */
  | { type: "togglePause" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "quit" }
  | { type: "retry" }
  | { type: "next" }
  | { type: "runFailed" }
  | { type: "runFinished"; result: RunResult; next?: string };

export const initialScreen: Screen = { name: "menu" };

/** The screen after `event`. Events that don't apply to the current screen leave it as it is (the same object). */
export function transition(screen: Screen, event: ScreenEvent): Screen {
  switch (screen.name) {
    case "menu":
      if (event.type === "play") return { name: "playing", levelId: event.levelId };
      if (event.type === "openSettings") return { name: "settings" };
      return screen;
    case "settings":
      return event.type === "back" ? { name: "menu" } : screen;
    case "playing":
      if (event.type === "togglePause" || event.type === "pause") return { name: "paused", levelId: screen.levelId };
      if (event.type === "runFailed") return { name: "failed", levelId: screen.levelId };
      if (event.type === "runFinished") {
        const { result, next } = event;
        return next === undefined
          ? { name: "results", levelId: screen.levelId, result }
          : { name: "results", levelId: screen.levelId, result, next };
      }
      return screen;
    case "paused":
      if (event.type === "togglePause" || event.type === "resume") return { name: "playing", levelId: screen.levelId };
      if (event.type === "quit") return { name: "menu" };
      return screen;
    case "failed":
    case "results":
      if (event.type === "retry") return { name: "playing", levelId: screen.levelId };
      if (event.type === "quit") return { name: "menu" };
      if (event.type === "next" && screen.name === "results" && screen.next !== undefined) {
        return { name: "playing", levelId: screen.next };
      }
      return screen;
  }
}
