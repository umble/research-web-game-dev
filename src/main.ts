import * as THREE from "three";
import { startRun } from "./core/run";
import { defaultTuning } from "./core/tuning";
import { noKeys, pressKey, releaseKey, takeInput, type KeyboardState } from "./input/keyboard";
import { devLevel } from "./levels/devLevel";
import { createChaseCamera } from "./render/cameraRig";
import { createWorldView } from "./render/worldView";

const container = document.getElementById("app")!;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

const level = devLevel;
const tuning = defaultTuning;
const run = startRun(level, { tuning });
const world = createWorldView(run.track, tuning);
const cameraRig = createChaseCamera(window.innerWidth / window.innerHeight);

const gameKeys = new Set(["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
let keyboard: KeyboardState = noKeys;
window.addEventListener("keydown", (e) => {
  if (gameKeys.has(e.code)) e.preventDefault(); // stop the page scrolling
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

world.update(run.state);
cameraRig.snap(world.cameraTarget);

const MAX_FRAME_DT = 0.1;
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, MAX_FRAME_DT);
  last = now;
  const taken = takeInput(keyboard);
  keyboard = taken.keyboard;
  run.step(dt, taken.input);
  world.update(run.state);
  cameraRig.update(world.cameraTarget, dt);
  renderer.render(world.scene, cameraRig.camera);
});
