import * as THREE from "three";
import { startRun } from "./core/run";
import { defaultTuning } from "./core/tuning";
import { inputFromKeys, noKeysHeld, pressKey, releaseKey, type HeldKeys } from "./input/keyboard";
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
const world = createWorldView(run.track, level.track.width, tuning);
const cameraRig = createChaseCamera(window.innerWidth / window.innerHeight);

let held: HeldKeys = noKeysHeld;
window.addEventListener("keydown", (e) => {
  held = pressKey(held, e.code);
});
window.addEventListener("keyup", (e) => {
  held = releaseKey(held, e.code);
});
window.addEventListener("blur", () => {
  held = noKeysHeld;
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
  run.step(dt, inputFromKeys(held));
  world.update(run.state);
  cameraRig.update(world.cameraTarget, dt);
  renderer.render(world.scene, cameraRig.camera);
});
