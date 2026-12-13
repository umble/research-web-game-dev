import { describe, expect, it } from "vitest";
import {
  browserProgressStore,
  createProgression,
  memoryProgressStore,
  SAVE_VERSION,
  type KeyValueStorage,
  type ProgressStore,
  type SaveData,
} from "./progress";
import type { RunResult } from "./run";

const order = ["one", "two", "three"];

function finished(stars: number): RunResult {
  return { coinsCollected: 0, coinsTotal: 0, healthLost: 0, stars };
}

/** A stand-in for the browser's localStorage. */
function fakeStorage(): KeyValueStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

describe("Progression", () => {
  it("starts with only the first Level unlocked and no Stars", () => {
    const progression = createProgression(order, memoryProgressStore());
    expect(order.map((id) => progression.isUnlocked(id))).toEqual([true, false, false]);
    expect(progression.bestStars("one")).toBe(0);
  });

  it("unlocks the next Level when a Run is finished", () => {
    const progression = createProgression(order, memoryProgressStore());
    progression.recordRun("one", finished(1));
    expect(order.map((id) => progression.isUnlocked(id))).toEqual([true, true, false]);
  });

  it("unlocks the next Level even for a finish with no Stars", () => {
    const progression = createProgression(order, memoryProgressStore());
    progression.recordRun("one", finished(0));
    expect(progression.isUnlocked("two")).toBe(true);
  });

  it("keeps the best Stars per Level, so a worse result never overwrites a better one", () => {
    const progression = createProgression(order, memoryProgressStore());
    progression.recordRun("one", finished(3));
    progression.recordRun("one", finished(1));
    expect(progression.bestStars("one")).toBe(3);
    progression.recordRun("two", finished(1));
    progression.recordRun("two", finished(2));
    expect(progression.bestStars("two")).toBe(2);
  });

  it("opens Play on the highest unlocked Level", () => {
    const progression = createProgression(order, memoryProgressStore());
    expect(progression.playLevel()).toBe("one");
    progression.recordRun("one", finished(1));
    expect(progression.playLevel()).toBe("two");
    progression.recordRun("two", finished(1));
    progression.recordRun("three", finished(1));
    expect(progression.playLevel()).toBe("three"); // the last Level, once every Level is cleared
  });

  it("offers the next Level only once it is unlocked", () => {
    const progression = createProgression(order, memoryProgressStore());
    expect(progression.nextLevel("one")).toBeUndefined();
    progression.recordRun("one", finished(2));
    expect(progression.nextLevel("one")).toBe("two");
    expect(progression.nextLevel("three")).toBeUndefined(); // no Level after the last
  });

  it("resets to a fresh start", () => {
    const store = memoryProgressStore();
    const progression = createProgression(order, store);
    progression.recordRun("one", finished(3));
    progression.reset();
    expect(progression.isUnlocked("two")).toBe(false);
    expect(progression.bestStars("one")).toBe(0);
    expect(createProgression(order, store).isUnlocked("two")).toBe(false);
  });

  it("carries progress over to a new session through the store", () => {
    const store = memoryProgressStore();
    createProgression(order, store).recordRun("one", finished(2));
    const later = createProgression(order, store);
    expect(later.isUnlocked("two")).toBe(true);
    expect(later.bestStars("one")).toBe(2);
  });

  it("ignores saved Levels that are no longer in the unlock order", () => {
    const store = memoryProgressStore({ version: SAVE_VERSION, bestStars: { gone: 3 } });
    const progression = createProgression(order, store);
    expect(progression.playLevel()).toBe("one");
  });
});

describe.each<[string, () => ProgressStore]>([
  ["in-memory", () => memoryProgressStore()],
  ["browser-storage", () => browserProgressStore(fakeStorage())],
])("%s ProgressStore", (_, makeStore) => {
  it("loads nothing before anything is saved", () => {
    expect(makeStore().load()).toBeUndefined();
  });

  it("round-trips save data, with its version", () => {
    const store = makeStore();
    const data: SaveData = { version: SAVE_VERSION, bestStars: { one: 3, two: 1 } };
    store.save(data);
    expect(store.load()).toEqual(data);
  });

  it("forgets the save data when cleared", () => {
    const store = makeStore();
    store.save({ version: SAVE_VERSION, bestStars: { one: 1 } });
    store.clear();
    expect(store.load()).toBeUndefined();
  });
});

describe("browser-storage ProgressStore", () => {
  it("survives a page reload: a new store on the same storage loads what the old one saved", () => {
    const storage = fakeStorage();
    browserProgressStore(storage).save({ version: SAVE_VERSION, bestStars: { one: 2 } });
    expect(browserProgressStore(storage).load()).toEqual({ version: SAVE_VERSION, bestStars: { one: 2 } });
  });

  it("writes the version into the stored data", () => {
    const storage = fakeStorage();
    browserProgressStore(storage).save({ version: SAVE_VERSION, bestStars: {} });
    expect(JSON.parse([...storage.items.values()][0]!)).toMatchObject({ version: SAVE_VERSION });
  });

  it.each([
    ["not JSON", "{oops"],
    ["an unknown version", JSON.stringify({ version: 999, bestStars: { one: 3 } })],
    ["the wrong shape", JSON.stringify({ version: SAVE_VERSION, bestStars: "lots" })],
    ["a non-number Star count", JSON.stringify({ version: SAVE_VERSION, bestStars: { one: "3" } })],
    ["a negative Star count", JSON.stringify({ version: SAVE_VERSION, bestStars: { one: -1 } })],
  ])("treats %s as no save data", (_, raw) => {
    const storage = fakeStorage();
    const store = browserProgressStore(storage);
    store.save({ version: SAVE_VERSION, bestStars: {} });
    for (const key of storage.items.keys()) storage.items.set(key, raw);
    expect(store.load()).toBeUndefined();
  });

  it("keeps the game running when storage is unavailable", () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    const store = browserProgressStore(broken);
    expect(() => store.save({ version: SAVE_VERSION, bestStars: {} })).not.toThrow();
    expect(store.load()).toBeUndefined();
    expect(() => store.clear()).not.toThrow();
  });
});
