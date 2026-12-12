import * as THREE from "three";
import { startRun } from "./core/run";
import { defaultTuning } from "./core/tuning";
import { isGameKey, noKeys, pressKey, releaseKey, takeInput, type KeyboardState } from "./input/keyboard";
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
  // Stop the page scrolling while running; on the screens after a Run, let Space/Enter press the focused button.
  if (run.state.status === "running" && isGameKey(e.code)) e.preventDefault();
  keyboard = pressKey(keyboard, e.code);
});
window.addEventListener("keyup", (e) => {
  keyboard = releaseKey(keyboard, e.code);
});
window.addEventListener("blur", () => {
  keyboard = noKeys;
});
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
  showRunStart();
}

const hud = createHud(container, tuning.startingHealth, restart);
showRunStart();

const MAX_FRAME_DT = 0.1;
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, MAX_FRAME_DT);
  last = now;
  const taken = takeInput(keyboard);
  keyboard = taken.keyboard;
  run.step(dt, taken.input);
  for (const event of run.events) if (event.type === "finished") hud.showResult(event.result);
  world.update(run.state, run.coins, dt);
  cameraRig.update(world.cameraTarget, dt);
  hud.update(run.state, run.coins.length);
  renderer.render(world.scene, cameraRig.camera);
});
