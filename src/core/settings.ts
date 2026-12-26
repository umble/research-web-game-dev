import { browserStore, memoryStore, type KeyValueStorage, type Store } from "./storage";

/** How much the renderer does: shadows and full resolution on high, neither on low. */
export type GraphicsQuality = "low" | "high";

/** The player's choices on the Settings screen. */
export interface Settings {
  soundOn: boolean;
  /** Sound volume, from 0 (silent) to 1 (full). */
  volume: number;
  graphics: GraphicsQuality;
}

/** The version of the saved settings format. Bump it when the shape changes, and teach the parser to read the old one. */
export const SETTINGS_VERSION = 1;

export const defaultSettings: Readonly<Settings> = { soundOn: true, volume: 0.7, graphics: "high" };

/** Where settings are kept: the same kind of Store as progress, under its own key, so resetting progress keeps them. */
export type SettingsStore = Store<Settings>;

const STORAGE_KEY = "runner-game.settings";

export function memorySettingsStore(initial?: Settings): SettingsStore {
  return memoryStore((s) => ({ ...s }), initial);
}

/** A SettingsStore kept in browser storage, so settings survive a page reload. */
export function browserSettingsStore(storage: KeyValueStorage): SettingsStore {
  // Saved with a version, so a later format can tell old settings apart.
  const store = browserStore<Settings & { version?: number }>(storage, STORAGE_KEY, parseSettings);
  return {
    load: store.load,
    clear: store.clear,
    save: (settings) => store.save({ version: SETTINGS_VERSION, ...settings }),
  };
}

/** Settings read back from storage, or undefined when they aren't a version this game understands. Missing or bad fields take their defaults. */
export function parseSettings(value: unknown): Settings | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { version, soundOn, volume, graphics } = value as Record<string, unknown>;
  if (version !== SETTINGS_VERSION) return undefined;
  return {
    soundOn: typeof soundOn === "boolean" ? soundOn : defaultSettings.soundOn,
    volume: typeof volume === "number" && Number.isFinite(volume) ? clampVolume(volume) : defaultSettings.volume,
    graphics: graphics === "low" || graphics === "high" ? graphics : defaultSettings.graphics,
  };
}

/** The current settings, saved straight away whenever they change. */
export interface SettingsKeeper {
  readonly current: Readonly<Settings>;
  /** Change some settings and save them. Volume is clamped to 0–1. */
  change(changes: Partial<Settings>): void;
}

export function createSettings(store: SettingsStore): SettingsKeeper {
  let current: Settings = { ...defaultSettings, ...store.load() };
  return {
    get current() {
      return current;
    },
    change(changes) {
      const next = { ...current, ...changes };
      next.volume = clampVolume(next.volume);
      current = next;
      store.save(current);
    },
  };
}

function clampVolume(volume: number): number {
  return Math.min(1, Math.max(0, volume));
}

/** How loud sounds play: 0 when sound is off, otherwise the volume. */
export function soundGain(settings: Readonly<Settings>): number {
  return settings.soundOn ? settings.volume : 0;
}
