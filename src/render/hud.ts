import type { RunState } from "../core/run";

/** On-screen display over the 3D view: Health while running, and the failed screen. */
export interface Hud {
  update(state: Readonly<RunState>): void;
}

const css = `
.hud { position: fixed; inset: 0; pointer-events: none; font-family: system-ui, sans-serif; color: #fff; }
.hud-health { position: absolute; top: 16px; left: 20px; font-size: 32px; letter-spacing: 4px; text-shadow: 0 2px 4px #0008; }
.hud-health .lost { opacity: 0.3; }
.hud-failed { position: absolute; inset: 0; display: none; flex-direction: column; align-items: center; justify-content: center;
  gap: 20px; background: #000a; pointer-events: auto; }
.hud-failed h1 { margin: 0; font-size: 48px; }
.hud-failed button { font-size: 22px; padding: 10px 32px; border: 0; border-radius: 8px; background: #ff7a1a; color: #fff; cursor: pointer; }
`;

export function createHud(container: HTMLElement, maxHealth: number, onRetry: () => void): Hud {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.className = "hud";
  root.innerHTML = `
    <div class="hud-health" aria-label="Health"></div>
    <div class="hud-failed" role="dialog" aria-label="Run failed">
      <h1>Run failed</h1>
      <button type="button">Retry</button>
    </div>`;
  container.appendChild(root);

  const health = root.querySelector<HTMLElement>(".hud-health")!;
  const failed = root.querySelector<HTMLElement>(".hud-failed")!;
  const retry = failed.querySelector("button")!;
  retry.addEventListener("click", onRetry);

  let shownHealth = -1;
  let shownFailed = false;

  return {
    update(state) {
      if (state.health !== shownHealth) {
        shownHealth = state.health;
        health.innerHTML = Array.from({ length: maxHealth }, (_, i) => (i < state.health ? "♥" : `<span class="lost">♥</span>`)).join("");
      }
      const isFailed = state.status === "failed";
      if (isFailed !== shownFailed) {
        shownFailed = isFailed;
        failed.style.display = isFailed ? "flex" : "none";
        if (isFailed) retry.focus();
      }
    },
  };
}
