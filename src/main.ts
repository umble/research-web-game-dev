import * as THREE from "three";
import { browserProgressStore, createProgression, memoryProgressStore, type ProgressStore } from "./core/progress";
import { startRun, type Run } from "./core/run";
import { browserSettingsStore, createSettings, memorySettingsStore, soundGain, type Settings, type SettingsStore } from "./core/settings";
import { defaultTuning } from "./core/tuning";
import { mergeKeyboardAndTouch } from "./input/input";
import { isGameKey, noKeys, pressKey, releaseKey, takeInput, type KeyboardState } from "./input/keyboard";
import { noTouch, takeTouchInput, touchEnd, touchMove, touchStart, type TouchPoint, type TouchState } from "./input/touch";
import { levelById, levelOrder } from "./levels/levels";
import { soundsFor } from "./audio/soundEffects";
import { createSoundPlayer } from "./audio/soundPlayer";
import { createChaseCamera } from "./render/cameraRig";
import { graphicsOptions } from "./render/graphics";
import { createHud, type HudAction } from "./render/hud";
import { createWorldView, type WorldView } from "./render/worldView";
import { initialScreen, transition, type Screen, type ScreenEvent } from "./ui/screens";

const container = document.getElementById("app")!;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const tuning = defaultTuning;
const settings = createSettings(settingsStore());
const sounds = createSoundPlayer();
sounds.setGain(soundGain(settings.current));
applyGraphics();
const progression = createProgression(levelOrder, progressStore());
let screen: Screen = initialScreen;
let levelId = progression.playLevel();
let run: Run = startRun(levelById(levelId), { tuning });
let world: WorldView = createWorldView(run, tuning, { shadows: renderer.shadowMap.enabled });
const cameraRig = createChaseCamera(window.innerWidth / window.innerHeight);

let keyboard: KeyboardState = noKeys;
window.addEventListener("keydown", (e) => {
  sounds.unlock();
  if (e.code === "Escape" && !e.repeat) {
    e.preventDefault();
    changeScreen({ type: "togglePause" });
    return;
  }
  // Stop the page scrolling while running; on the other screens, let Space/Enter press the focused button.
  if (screen.name === "playing" && isGameKey(e.code)) e.preventDefault();
  keyboard = pressKey(keyboard, e.code);
});
window.addEventListener("keyup", (e) => {
  keyboard = releaseKey(keyboard, e.code);
});
window.addEventListener("blur", clearInput);

// Touch: one finger at a time steers by dragging and flicks for Moves. The canvas takes no browser gestures.
let touch: TouchState = noTouch;
let touchId: number | null = null;
const canvas = renderer.domElement;
canvas.style.touchAction = "none";
const touchPoint = (e: PointerEvent): TouchPoint => ({ x: e.clientX, y: e.clientY, time: e.timeStamp / 1000 });
canvas.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch" || touchId !== null) return;
  hud.showTouchControls();
  touchId = e.pointerId;
  touch = touchStart(touch, touchPoint(e));
});
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerId === touchId) touch = touchMove(touch, touchPoint(e), tuning);
});
const endTouch = (e: PointerEvent) => {
  if (e.pointerId !== touchId) return;
  touchId = null;
  touch = touchEnd(touch, touchPoint(e), tuning);
};
canvas.addEventListener("pointerup", endTouch);
canvas.addEventListener("pointercancel", endTouch);

/** Forget every key and finger, so nothing held carries over (into a new Run, a pause, or another window). */
function clearInput(): void {
  keyboard = noKeys;
  touch = noTouch;
  touchId = null;
}
window.addEventListener("resize", () => {
  renderer.setPixelRatio(graphicsOptions(settings.current.graphics, window.devicePixelRatio).pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  cameraRig.camera.aspect = window.innerWidth / window.innerHeight;
  cameraRig.camera.updateProjectionMatrix();
});

/** Progress kept in browser storage; in memory only when the browser blocks storage (reading `localStorage` can throw). */
function progressStore(): ProgressStore {
  try {
    return browserProgressStore(window.localStorage);
  } catch {
    return memoryProgressStore();
  }
}

/** Settings kept in browser storage, like progress; in memory only when the browser blocks storage. */
function settingsStore(): SettingsStore {
  try {
    return browserSettingsStore(window.localStorage);
  } catch {
    return memorySettingsStore();
  }
}

/** Set the renderer's resolution and shadows for the graphics quality. Returns whether shadows changed. */
function applyGraphics(): boolean {
  const options = graphicsOptions(settings.current.graphics, window.devicePixelRatio);
  renderer.setPixelRatio(options.pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  const changed = renderer.shadowMap.enabled !== options.shadows;
  renderer.shadowMap.enabled = options.shadows;
  return changed;
}

/** Change settings from the Settings screen, and apply them straight away. */
function changeSettings(changes: Partial<Settings>): void {
  settings.change(changes);
  sounds.setGain(soundGain(settings.current));
  if (applyGraphics()) {
    // Shadows are built into the scene's meshes and materials, so rebuild it.
    world.dispose();
    world = createWorldView(run, tuning, { shadows: renderer.shadowMap.enabled });
    world.update(run, 0);
  }
  hud.showSettings(settings.current);
}

/** Start a fresh Run of a Level, building its scene if it isn't the one showing, with the camera snapped into place. */
function startLevel(id: string): void {
  run = startRun(levelById(id), { tuning });
  if (id !== levelId) {
    world.dispose();
    levelId = id;
    world = createWorldView(run, tuning, { shadows: renderer.shadowMap.enabled });
  }
  world.update(run, 0);
  cameraRig.snap(world.cameraTarget);
  hud.update(run.state, run.coins.length);
}

/** Move the screen state machine on, and start a Run or show the Level Play will open as the new screen needs. */
function changeScreen(event: ScreenEvent): void {
  const previous = screen;
  screen = transition(screen, event);
  if (screen === previous) return;
  clearInput();
  if (screen.name === "playing" && previous.name !== "paused") startLevel(screen.levelId);
  // Behind the menu, show the start of the Level that Play opens.
  if (screen.name === "menu") startLevel(progression.playLevel());
  hud.showScreen(screen);
}

/** A HUD button press, as a screen event. Play opens the highest unlocked Level. */
function toScreenEvent(action: HudAction): ScreenEvent {
  switch (action) {
    case "play":
      return { type: "play", levelId: progression.playLevel() };
    case "settings":
      return { type: "openSettings" };
    default:
      return { type: action };
  }
}

const hud = createHud(container, tuning, {
  action: (action) => changeScreen(toScreenEvent(action)),
  changeSettings,
  resetProgress() {
    progression.reset();
    // Behind the menu, show the Level Play now opens.
    startLevel(progression.playLevel());
  },
  interacted: () => sounds.unlock(),
});
hud.showSettings(settings.current);
if (window.matchMedia("(pointer: coarse)").matches) hud.showTouchControls();
startLevel(levelId);
hud.showScreen(screen);

const MAX_FRAME_DT = 0.1;
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, MAX_FRAME_DT);
  last = now;
  const fromKeys = takeInput(keyboard);
  keyboard = fromKeys.keyboard;
  const fromTouch = takeTouchInput(touch);
  touch = fromTouch.touch;
  const playing = screen.name === "playing";
  if (playing) {
    run.step(dt, mergeKeyboardAndTouch(fromKeys.input, fromTouch.input));
    for (const sound of soundsFor(run.events)) sounds.play(sound);
    for (const event of run.events) {
      if (event.type === "failed") changeScreen({ type: "runFailed" });
      if (event.type === "finished") {
        progression.recordRun(levelId, event.result);
        changeScreen({ type: "runFinished", result: event.result, next: progression.nextLevel(levelId) });
      }
    }
  }
  world.update(run, playing ? dt : 0);
  cameraRig.update(world.cameraTarget, dt);
  hud.update(run.state, run.coins.length);
  renderer.render(world.scene, cameraRig.camera);
});
