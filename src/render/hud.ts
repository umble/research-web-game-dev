import type { RunState } from "../core/run";
import type { GraphicsQuality, Settings } from "../core/settings";
import type { Tuning } from "../core/tuning";
import type { Screen } from "../ui/screens";
import { appVersion } from "../version";
import { POWER_UP_COLOURS } from "./powerUpColours";

/** On-screen display over the 3D view: Health, Coins, progress and Power-up timers while running, and the screens after a Run. */
export interface Hud {
  /** Show the latest Run state; `coinsTotal` is how many Coins the Level has. */
  update(state: Readonly<RunState>, coinsTotal: number): void;
  /** Show the full screen for `screen` (the menu, Settings, pause, failed or results), or none while playing. */
  showScreen(screen: Screen): void;
  /** Show the on-screen pause button, for players without a keyboard. */
  showTouchControls(): void;
  /** Show the current settings on the Settings screen. */
  showSettings(settings: Readonly<Settings>): void;
}

/** A button the player pressed on one of the HUD's screens. */
export type HudAction = "play" | "settings" | "back" | "pause" | "resume" | "quit" | "retry" | "next";

/** What the HUD tells the game. */
export interface HudCallbacks {
  /** The player pressed a button on one of the screens. */
  action(action: HudAction): void;
  /** The player changed a setting. */
  changeSettings(changes: Partial<Settings>): void;
  /** The player confirmed resetting all progress. */
  resetProgress(): void;
  /** The player pressed something: a chance to start audio, which browsers only allow after a press. */
  interacted(): void;
}

const css = `
.hud { position: fixed; inset: 0; pointer-events: none; font-family: system-ui, sans-serif; color: #fff; }
.hud-health { position: absolute; top: 16px; left: 20px; font-size: 32px; letter-spacing: 4px; text-shadow: 0 2px 4px #0008; }
.hud-health .lost { opacity: 0.3; }
.hud-powerups { position: absolute; top: 64px; left: 20px; display: flex; flex-direction: column; gap: 6px; }
.hud-powerup { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 600; text-shadow: 0 1px 3px #0008; }
.hud-powerup-bar { width: 90px; height: 8px; border-radius: 4px; background: #0006; overflow: hidden; }
.hud-powerup-fill { height: 100%; background: var(--colour); }
.hud-powerup-name { color: var(--colour); min-width: 64px; }
.hud-coins { position: absolute; top: 20px; right: 24px; font-size: 26px; font-weight: 600; text-shadow: 0 2px 4px #0008; }
.hud-coins::before { content: ""; display: inline-block; width: 0.8em; height: 0.8em; margin-right: 8px; border-radius: 50%;
  background: #ffc61a; box-shadow: inset 0 0 0 3px #e0a000; vertical-align: -0.05em; }
.hud-progress { position: absolute; top: 24px; left: 50%; width: min(40vw, 360px); height: 10px; transform: translateX(-50%);
  border-radius: 5px; background: #0006; overflow: hidden; }
.hud-progress-fill { height: 100%; width: 0; background: #fff; }
.hud-screen { position: absolute; inset: 0; display: none; flex-direction: column; align-items: center; justify-content: center;
  gap: 20px; background: #000a; pointer-events: auto; text-align: center; }
.hud-screen h1 { margin: 0; font-size: 48px; }
.hud-screen p { margin: 0; font-size: 22px; }
.hud-stars { font-size: 56px; letter-spacing: 8px; color: #ffc61a; }
.hud-stars .missed { color: #fff4; }
.hud-buttons { display: flex; gap: 16px; flex-wrap: wrap; justify-content: center; }
.hud-menu { background: #000c; }
.hud-menu h1 { font-size: 64px; letter-spacing: 2px; }
.hud-menu .hud-buttons { flex-direction: column; min-width: 220px; }
.hud-screen button { font-size: 22px; padding: 10px 32px; border: 0; border-radius: 8px; background: #ff7a1a; color: #fff; cursor: pointer; }
.hud-screen button.secondary { background: #fff2; }
.hud-settings-form { display: grid; grid-template-columns: auto auto; gap: 18px 24px; align-items: center; font-size: 20px; text-align: left; }
.hud-settings-form input[type="checkbox"] { width: 24px; height: 24px; accent-color: #ff7a1a; }
.hud-settings-form input[type="range"] { width: 200px; accent-color: #ff7a1a; }
.hud-segmented { display: flex; gap: 8px; }
.hud-screen .hud-segmented button { font-size: 18px; padding: 6px 18px; background: #fff2; }
.hud-screen .hud-segmented button[aria-pressed="true"] { background: #ff7a1a; }
.hud-screen button.danger { background: #c0392b; }
.hud-reset-confirm { display: flex; flex-direction: column; gap: 12px; align-items: center; }
.hud-reset-confirm[hidden], .hud-reset-done[hidden] { display: none; }
.hud-reset-done { font-size: 18px; opacity: 0.8; }
.hud-version { position: absolute; right: 16px; bottom: 12px; font-size: 14px; opacity: 0.6; }
.hud-pause { position: absolute; top: 56px; right: 20px; display: none; width: 48px; height: 48px; border: 0; border-radius: 50%;
  background: #0006; color: #fff; font-size: 20px; pointer-events: auto; cursor: pointer; }
`;

/** Buttons for the screens after a Run. `next` adds Next, shown only when the next Level is unlocked. */
const afterRunButtons = (next: boolean) => `
  <div class="hud-buttons">
    ${next ? `<button type="button" data-action="next" hidden>Next</button>` : ""}
    <button type="button" data-action="retry">Retry</button>
    <button type="button" class="secondary" data-action="quit">Menu</button>
  </div>`;

/** The tuning numbers the HUD needs: maximum Health, and Power-up durations for the timer bars. */
export type HudTuning = Pick<Tuning, "startingHealth" | "magnetDuration" | "boostDuration">;

export function createHud(container: HTMLElement, tuning: HudTuning, callbacks: HudCallbacks): Hud {
  const maxHealth = tuning.startingHealth;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.className = "hud";
  root.innerHTML = `
    <div class="hud-health" aria-label="Health"></div>
    <div class="hud-powerups" aria-label="Active Power-ups"></div>
    <div class="hud-progress" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100">
      <div class="hud-progress-fill"></div>
    </div>
    <div class="hud-coins" aria-label="Coins"></div>
    <button type="button" class="hud-pause" aria-label="Pause">❚❚</button>
    <div class="hud-screen hud-paused" role="dialog" aria-label="Paused">
      <h1>Paused</h1>
      <div class="hud-buttons">
        <button type="button" data-action="resume">Resume</button>
        <button type="button" class="secondary" data-action="quit">Quit to menu</button>
      </div>
    </div>
    <div class="hud-screen hud-failed" role="dialog" aria-label="Run failed">
      <h1>Run failed</h1>
      ${afterRunButtons(false)}
    </div>
    <div class="hud-screen hud-results" role="dialog" aria-label="Level cleared">
      <h1>Level cleared</h1>
      <div class="hud-stars" aria-label="Stars"></div>
      <p class="hud-result-coins"></p>
      ${afterRunButtons(true)}
    </div>
    <div class="hud-screen hud-menu" role="dialog" aria-label="Main menu">
      <h1>Runner</h1>
      <div class="hud-buttons">
        <button type="button" data-action="play">Play</button>
        <button type="button" class="secondary" data-action="settings">Settings</button>
      </div>
      <p class="hud-version" aria-label="Version">v${appVersion}</p>
    </div>
    <div class="hud-screen hud-settings" role="dialog" aria-label="Settings">
      <h1>Settings</h1>
      <div class="hud-settings-form">
        <label for="hud-sound-on">Sound</label>
        <input type="checkbox" id="hud-sound-on" class="hud-sound-on">
        <label for="hud-volume">Volume</label>
        <input type="range" id="hud-volume" class="hud-volume" min="0" max="100" step="5">
        <span id="hud-graphics-label">Graphics</span>
        <div class="hud-segmented" role="group" aria-labelledby="hud-graphics-label">
          <button type="button" data-graphics="low">Low</button>
          <button type="button" data-graphics="high">High</button>
        </div>
      </div>
      <div class="hud-buttons">
        <button type="button" class="secondary hud-reset">Reset progress</button>
      </div>
      <div class="hud-reset-confirm" role="alertdialog" aria-label="Reset progress?" hidden>
        <p>Reset all progress? Your Stars and unlocked Levels will be lost.</p>
        <div class="hud-buttons">
          <button type="button" class="danger hud-reset-yes">Reset</button>
          <button type="button" class="secondary hud-reset-no">Cancel</button>
        </div>
      </div>
      <p class="hud-reset-done" role="status" hidden>Progress reset.</p>
      <div class="hud-buttons"><button type="button" class="secondary" data-action="back">Back</button></div>
    </div>`;
  container.appendChild(root);

  const health = root.querySelector<HTMLElement>(".hud-health")!;
  const powerUps = root.querySelector<HTMLElement>(".hud-powerups")!;
  const progress = root.querySelector<HTMLElement>(".hud-progress")!;
  const progressFill = root.querySelector<HTMLElement>(".hud-progress-fill")!;
  const coins = root.querySelector<HTMLElement>(".hud-coins")!;
  const failed = root.querySelector<HTMLElement>(".hud-failed")!;
  const results = root.querySelector<HTMLElement>(".hud-results")!;
  const menu = root.querySelector<HTMLElement>(".hud-menu")!;
  const settings = root.querySelector<HTMLElement>(".hud-settings")!;
  const paused = root.querySelector<HTMLElement>(".hud-paused")!;
  const pauseButton = root.querySelector<HTMLButtonElement>(".hud-pause")!;
  const stars = results.querySelector<HTMLElement>(".hud-stars")!;
  const resultCoins = results.querySelector<HTMLElement>(".hud-result-coins")!;
  const nextButton = results.querySelector<HTMLButtonElement>('[data-action="next"]')!;

  for (const button of root.querySelectorAll<HTMLButtonElement>("button[data-action]")) {
    button.addEventListener("click", () => callbacks.action(button.dataset.action as HudAction));
  }
  pauseButton.addEventListener("click", () => callbacks.action("pause"));
  root.addEventListener("pointerdown", () => callbacks.interacted());

  const soundOn = settings.querySelector<HTMLInputElement>(".hud-sound-on")!;
  const volume = settings.querySelector<HTMLInputElement>(".hud-volume")!;
  const graphicsButtons = [...settings.querySelectorAll<HTMLButtonElement>("[data-graphics]")];
  const resetButton = settings.querySelector<HTMLButtonElement>(".hud-reset")!;
  const resetConfirm = settings.querySelector<HTMLElement>(".hud-reset-confirm")!;
  const resetDone = settings.querySelector<HTMLElement>(".hud-reset-done")!;
  soundOn.addEventListener("change", () => callbacks.changeSettings({ soundOn: soundOn.checked }));
  volume.addEventListener("input", () => callbacks.changeSettings({ volume: Number(volume.value) / 100 }));
  for (const button of graphicsButtons) {
    button.addEventListener("click", () => callbacks.changeSettings({ graphics: button.dataset.graphics as GraphicsQuality }));
  }
  /** Show the reset confirmation, or hide it again. */
  function confirmingReset(confirming: boolean): void {
    resetConfirm.hidden = !confirming;
    resetButton.hidden = confirming;
    if (confirming) resetDone.hidden = true;
    (confirming ? resetConfirm.querySelector<HTMLButtonElement>(".hud-reset-no")! : resetButton).focus();
  }
  resetButton.addEventListener("click", () => confirmingReset(true));
  settings.querySelector(".hud-reset-no")!.addEventListener("click", () => confirmingReset(false));
  settings.querySelector(".hud-reset-yes")!.addEventListener("click", () => {
    callbacks.resetProgress();
    confirmingReset(false);
    resetDone.hidden = false;
  });

  let shownHealth = -1;
  let shownProgress = -1;
  let shownCoins = "";
  let shownPowerUps = "";
  let touchControls = false;
  let playing = false;
  const screens = { menu, settings, paused, failed, results, playing: null } as const;

  function updatePauseButton(): void {
    pauseButton.style.display = touchControls && playing ? "block" : "none";
  }

  /** Show one of the full screens, or none, and focus its first visible button. */
  function show(element: HTMLElement | null): void {
    for (const s of [failed, results, menu, settings, paused]) s.style.display = s === element ? "flex" : "none";
    element?.querySelector<HTMLButtonElement>("button:not([hidden])")?.focus();
  }

  return {
    update(state, coinsTotal) {
      if (state.health !== shownHealth) {
        shownHealth = state.health;
        health.innerHTML = pips("♥", state.health, maxHealth, "lost");
      }
      const percent = Math.round(state.progress * 100);
      if (percent !== shownProgress) {
        shownProgress = percent;
        progressFill.style.width = `${percent}%`;
        progress.setAttribute("aria-valuenow", String(percent));
      }
      const powerUpHtml = activePowerUps(state, tuning);
      if (powerUpHtml !== shownPowerUps) {
        shownPowerUps = powerUpHtml;
        powerUps.innerHTML = powerUpHtml;
      }
      const coinText = `${state.coinsCollected} / ${coinsTotal}`;
      if (coinText !== shownCoins) {
        shownCoins = coinText;
        coins.textContent = coinText;
      }
    },
    showScreen(screen) {
      if (screen.name === "results") {
        const { result } = screen;
        stars.innerHTML = pips("★", result.stars, 3, "missed");
        stars.setAttribute("aria-label", `${result.stars} of 3 Stars`);
        resultCoins.textContent = `Coins: ${result.coinsCollected} / ${result.coinsTotal}`;
        nextButton.hidden = screen.next === undefined;
      }
      if (screen.name === "settings") {
        resetConfirm.hidden = true;
        resetButton.hidden = false;
        resetDone.hidden = true;
      }
      playing = screen.name === "playing";
      updatePauseButton();
      show(screens[screen.name]);
    },
    showTouchControls() {
      touchControls = true;
      updatePauseButton();
    },
    showSettings(current) {
      soundOn.checked = current.soundOn;
      volume.value = String(Math.round(current.volume * 100));
      volume.disabled = !current.soundOn;
      for (const button of graphicsButtons) button.setAttribute("aria-pressed", String(button.dataset.graphics === current.graphics));
    },
  };
}

/** One row per active Power-up: a Shield waiting for a Hit, and Magnet and Boost with the seconds left and a bar. */
function activePowerUps(state: Readonly<RunState>, tuning: HudTuning): string {
  const rows: string[] = [];
  if (state.shielded) rows.push(powerUpRow("Shield", POWER_UP_COLOURS.shield, ""));
  if (state.magnetFor > 0) rows.push(timedRow("Magnet", POWER_UP_COLOURS.magnet, state.magnetFor, tuning.magnetDuration));
  if (state.boostFor > 0) rows.push(timedRow("Boost", POWER_UP_COLOURS.boost, state.boostFor, tuning.boostDuration));
  return rows.join("");
}

function timedRow(name: string, colour: string, left: number, duration: number): string {
  // Whole percent steps, so the HUD only redraws when the bar visibly changes.
  const percent = Math.round(Math.min(1, left / duration) * 100);
  const bar = `<div class="hud-powerup-bar"><div class="hud-powerup-fill" style="width: ${percent}%"></div></div>`;
  return powerUpRow(name, colour, `${bar}<span>${Math.ceil(left)}s</span>`);
}

function powerUpRow(name: string, colour: string, extra: string): string {
  return `<div class="hud-powerup" style="--colour: ${colour}"><span class="hud-powerup-name">${name}</span>${extra}</div>`;
}

/** `total` copies of `glyph`, the first `filled` plain and the rest dimmed with the `dimClass` class. */
function pips(glyph: string, filled: number, total: number, dimClass: string): string {
  return Array.from({ length: total }, (_, i) => (i < filled ? glyph : `<span class="${dimClass}">${glyph}</span>`)).join("");
}
