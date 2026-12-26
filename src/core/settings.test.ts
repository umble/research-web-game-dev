import { describe, expect, it } from "vitest";
import {
  browserSettingsStore,
  createSettings,
  defaultSettings,
  memorySettingsStore,
  parseSettings,
  SETTINGS_VERSION,
  soundGain,
} from "./settings";
import { browserProgressStore, SAVE_VERSION } from "./progress";
import type { KeyValueStorage } from "./storage";

function fakeStorage(): KeyValueStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

describe("Settings", () => {
  it("starts from the defaults when nothing is saved", () => {
    expect(createSettings(memorySettingsStore()).current).toEqual(defaultSettings);
  });

  it("saves each change straight away", () => {
    const store = memorySettingsStore();
    createSettings(store).change({ soundOn: false, graphics: "low" });
    expect(store.load()).toEqual({ ...defaultSettings, soundOn: false, graphics: "low" });
  });

  it("keeps volume between 0 and 1", () => {
    const settings = createSettings(memorySettingsStore());
    settings.change({ volume: 3 });
    expect(settings.current.volume).toBe(1);
    settings.change({ volume: -1 });
    expect(settings.current.volume).toBe(0);
  });

  it("survives a page reload through browser storage", () => {
    const storage = fakeStorage();
    createSettings(browserSettingsStore(storage)).change({ volume: 0.25, graphics: "low" });
    const reloaded = createSettings(browserSettingsStore(storage));
    expect(reloaded.current).toEqual({ soundOn: true, volume: 0.25, graphics: "low" });
  });

  it("is kept apart from progress, so resetting progress leaves settings alone", () => {
    const storage = fakeStorage();
    createSettings(browserSettingsStore(storage)).change({ soundOn: false });
    const progress = browserProgressStore(storage);
    progress.save({ version: SAVE_VERSION, bestStars: { one: 3 } });
    progress.clear();
    expect(createSettings(browserSettingsStore(storage)).current.soundOn).toBe(false);
  });

  it("falls back to the defaults for unreadable or unknown saved settings", () => {
    const storage = fakeStorage();
    storage.items.set("runner-game.settings", "not json");
    expect(createSettings(browserSettingsStore(storage)).current).toEqual(defaultSettings);
    expect(parseSettings({ version: SETTINGS_VERSION + 1, soundOn: false })).toBeUndefined();
  });

  it("repairs bad fields one at a time", () => {
    expect(parseSettings({ version: SETTINGS_VERSION, soundOn: "yes", volume: 0.4, graphics: "ultra" })).toEqual({
      soundOn: defaultSettings.soundOn,
      volume: 0.4,
      graphics: defaultSettings.graphics,
    });
  });

  it("plays sound at the volume, or not at all when sound is off", () => {
    expect(soundGain({ ...defaultSettings, volume: 0.3 })).toBe(0.3);
    expect(soundGain({ ...defaultSettings, soundOn: false, volume: 0.3 })).toBe(0);
  });
});
