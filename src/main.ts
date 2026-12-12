import * as THREE from "three";
import { startRun } from "./core/run";
import { defaultTuning } from "./core/tuning";
import type { RunInput } from "./core/run";
import { isGameKey, noKeys, pressKey, releaseKey, takeInput, type KeyboardState } from "./input/keyboard";
import { noTouch, takeTouchInput, touchEnd, touchMove, touchStart, type TouchPoint, type TouchState } from "./input/touch";
import { devLevel } from "./levels/devLevel";
import { createChaseCamera } from "./render/cameraRig";
import { createHud } from "./render/hud";
import { createWorldView } from "./render/worldView";

const container = document.getElementById("app")!;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

const level = devLevel;
const tuning = defaultTuning;
let run = startRun(level, { tuning });
const world = createWorldView(run, tuning);
const cameraRig = createChaseCamera(window.innerWidth / window.innerHeight);

let keyboard: KeyboardState = noKeys;
window.addEventListener("keydown", (e) => {
  // Stop the page scrolling while running; on the paused screen and the screens after a Run, let Space/Enter press the focused button.
  if (run.state.status === "running" && !paused && isGameKey(e.code)) e.preventDefault();
  keyboard = pressKey(keyboard, e.code);
});
window.addEventListener("keyup", (e) => {
  keyboard = releaseKey(keyboard, e.code);
});
window.addEventListener("blur", () => {
  keyboard = noKeys;
  touch = noTouch;
});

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
window.addEventListener("resize", () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  cameraRig.camera.aspect = window.innerWidth / window.innerHeight;
  cameraRig.camera.updateProjectionMatrix();
});

/** Show the current Run from its start, with the camera snapped into place. */
function showRunStart(): void {
  world.update(run.state, run.coins, 0);
  cameraRig.snap(world.cameraTarget);
  hud.reset();
  hud.update(run.state, run.coins.length);
}

function restart(): void {
  run = startRun(level, { tuning });
  keyboard = noKeys;
  touch = noTouch;
  showRunStart();
}

let paused = false;
const hud = createHud(container, tuning.startingHealth, {
  retry: restart,
  pauseChanged(pause) {
    paused = pause;
    keyboard = noKeys;
    touch = noTouch;
    touchId = null;
  },
});
if (window.matchMedia("(pointer: coarse)").matches) hud.showTouchControls();
showRunStart();

/** Keyboard and touch together: a held steering key wins over a drag, and either can request a Move. */
function combine(keys: RunInput, finger: RunInput): RunInput {
  const steer = keys.steer !== 0 ? keys.steer : finger.steer;
  const move = keys.move ?? finger.move;
  return move ? { steer, move } : { steer };
}

const MAX_FRAME_DT = 0.1;
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, MAX_FRAME_DT);
  last = now;
  const fromKeys = takeInput(keyboard);
  keyboard = fromKeys.keyboard;
  const fromTouch = takeTouchInput(touch);
  touch = fromTouch.touch;
  if (!paused) run.step(dt, combine(fromKeys.input, fromTouch.input));
  for (const event of run.events) if (event.type === "finished") hud.showResult(event.result);
  world.update(run.state, run.coins, dt);
  cameraRig.update(world.cameraTarget, dt);
  hud.update(run.state, run.coins.length);
  renderer.render(world.scene, cameraRig.camera);
});
