import type { RunResult, RunState } from "../core/run";
import type { Tuning } from "../core/tuning";
import { appVersion } from "../version";
import { POWER_UP_COLOURS } from "./powerUpColours";

/** On-screen display over the 3D view: Health, Coins, progress and Power-up timers while running, and the screens after a Run. */
export interface Hud {
  /** Show the latest Run state; `coinsTotal` is how many Coins the Level has. */
  update(state: Readonly<RunState>, coinsTotal: number): void;
  /** Show the results screen for a finished Run. */
  showResult(result: RunResult): void;
  /** Hide every screen, ready for a new Run. */
  reset(): void;
  /** Show the on-screen pause button, for players without a keyboard. */
  showTouchControls(): void;
}

export interface HudCallbacks {
  /** Start the Level again: from Retry, and from Play on the placeholder menu screen. */
  retry(): void;
  /** The player paused or resumed the Run. */
  pauseChanged(paused: boolean): void;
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
.hud-buttons { display: flex; gap: 16px; }
.hud-screen button { font-size: 22px; padding: 10px 32px; border: 0; border-radius: 8px; background: #ff7a1a; color: #fff; cursor: pointer; }
.hud-screen button.secondary { background: #fff2; }
.hud-version { position: absolute; right: 16px; bottom: 12px; font-size: 14px; opacity: 0.6; }
.hud-pause { position: absolute; top: 56px; right: 20px; display: none; width: 48px; height: 48px; border: 0; border-radius: 50%;
  background: #0006; color: #fff; font-size: 20px; pointer-events: auto; cursor: pointer; }
`;

const buttons = `
  <div class="hud-buttons">
    <button type="button" data-action="retry">Retry</button>
    <button type="button" class="secondary" data-action="menu">Menu</button>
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
      <div class="hud-buttons"><button type="button" data-action="resume">Resume</button></div>
    </div>
    <div class="hud-screen hud-failed" role="dialog" aria-label="Run failed">
      <h1>Run failed</h1>
      ${buttons}
    </div>
    <div class="hud-screen hud-finished" role="dialog" aria-label="Level cleared">
      <h1>Level cleared</h1>
      <div class="hud-stars" aria-label="Stars"></div>
      <p class="hud-result-coins"></p>
      ${buttons}
    </div>
    <div class="hud-screen hud-menu" role="dialog" aria-label="Menu">
      <h1>Menu</h1>
      <p>The main menu is coming soon.</p>
      <div class="hud-buttons"><button type="button" data-action="retry">Play</button></div>
      <p class="hud-version" aria-label="Version">v${appVersion}</p>
    </div>`;
  container.appendChild(root);

  const health = root.querySelector<HTMLElement>(".hud-health")!;
  const powerUps = root.querySelector<HTMLElement>(".hud-powerups")!;
  const progress = root.querySelector<HTMLElement>(".hud-progress")!;
  const progressFill = root.querySelector<HTMLElement>(".hud-progress-fill")!;
  const coins = root.querySelector<HTMLElement>(".hud-coins")!;
  const failed = root.querySelector<HTMLElement>(".hud-failed")!;
  const finished = root.querySelector<HTMLElement>(".hud-finished")!;
  const menu = root.querySelector<HTMLElement>(".hud-menu")!;
  const paused = root.querySelector<HTMLElement>(".hud-paused")!;
  const pauseButton = root.querySelector<HTMLButtonElement>(".hud-pause")!;
  const stars = finished.querySelector<HTMLElement>(".hud-stars")!;
  const resultCoins = finished.querySelector<HTMLElement>(".hud-result-coins")!;

  for (const button of root.querySelectorAll<HTMLButtonElement>("button[data-action]")) {
    button.addEventListener("click", () => {
      if (button.dataset.action === "menu") showScreen(menu);
      else if (button.dataset.action === "resume") setPaused(false);
      else callbacks.retry();
    });
  }
  pauseButton.addEventListener("click", () => setPaused(true));

  let shownHealth = -1;
  let shownProgress = -1;
  let shownCoins = "";
  let shownPowerUps = "";
  let shownFailed = false;
  let touchControls = false;
  let shownRunning = true;
  let isPaused = false;

  function setPaused(pause: boolean): void {
    isPaused = pause;
    showScreen(pause ? paused : null);
    updatePauseButton();
    callbacks.pauseChanged(pause);
  }

  function updatePauseButton(): void {
    pauseButton.style.display = touchControls && shownRunning && !isPaused ? "block" : "none";
  }

  /** Show one of the full screens, or none, and focus its first button. */
  function showScreen(screen: HTMLElement | null): void {
    for (const s of [failed, finished, menu, paused]) s.style.display = s === screen ? "flex" : "none";
    screen?.querySelector("button")?.focus();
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
      if ((state.status === "running") !== shownRunning) {
        shownRunning = state.status === "running";
        updatePauseButton();
      }
      const isFailed = state.status === "failed";
      if (isFailed !== shownFailed) {
        shownFailed = isFailed;
        if (isFailed) showScreen(failed);
      }
    },
    showResult(result) {
      stars.innerHTML = pips("★", result.stars, 3, "missed");
      stars.setAttribute("aria-label", `${result.stars} of 3 Stars`);
      resultCoins.textContent = `Coins: ${result.coinsCollected} / ${result.coinsTotal}`;
      showScreen(finished);
    },
    reset() {
      shownFailed = false;
      if (isPaused) setPaused(false);
      showScreen(null);
    },
    showTouchControls() {
      touchControls = true;
      updatePauseButton();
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
