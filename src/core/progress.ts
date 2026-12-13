import type { RunResult } from "./run";

/** The version of the save data format. Bump it when the shape changes, and teach `load` to read the old one. */
export const SAVE_VERSION = 1;

/** What is saved between sessions: the best Stars earned on each cleared Level, by Level id. A Level is cleared once it has an entry. */
export interface SaveData {
  version: typeof SAVE_VERSION;
  bestStars: Record<string, number>;
}

/** Where progress is kept. The game uses browser storage, tests use memory, and a backend can replace either later. */
export interface ProgressStore {
  /** The saved data, or undefined when there is none (or it can't be read). */
  load(): SaveData | undefined;
  /** Replace the saved data with `data`. */
  save(data: SaveData): void;
  /** Forget the saved data. */
  clear(): void;
}

/** A ProgressStore that lives only as long as the object, optionally starting from `initial`. */
export function memoryProgressStore(initial?: SaveData): ProgressStore {
  let saved = initial && copy(initial);
  return {
    load: () => saved && copy(saved),
    save(data) {
      saved = copy(data);
    },
    clear() {
      saved = undefined;
    },
  };
}

/** The part of the browser's `Storage` (such as `localStorage`) that the browser-storage ProgressStore uses. */
export type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const STORAGE_KEY = "runner-game.progress";

/**
 * A ProgressStore kept in browser storage, so progress survives a page reload.
 * Storage that is blocked or full never stops the game: the progress just isn't kept.
 */
export function browserProgressStore(storage: KeyValueStorage): ProgressStore {
  return {
    load() {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        return raw === null ? undefined : parseSaveData(JSON.parse(raw));
      } catch {
        return undefined;
      }
    },
    save(data) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        // Not saved; the game carries on.
      }
    },
    clear() {
      try {
        storage.removeItem(STORAGE_KEY);
      } catch {
        // Nothing to clear that we can reach.
      }
    },
  };
}

/** Save data read back from storage, or undefined when it isn't a version this game understands. */
function parseSaveData(value: unknown): SaveData | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { version, bestStars } = value as Record<string, unknown>;
  if (version !== SAVE_VERSION || typeof bestStars !== "object" || bestStars === null) return undefined;
  const entries = Object.entries(bestStars);
  if (!entries.every(([, stars]) => Number.isInteger(stars) && (stars as number) >= 0)) return undefined;
  return { version, bestStars: Object.fromEntries(entries) as Record<string, number> };
}

function copy(data: SaveData): SaveData {
  return { version: data.version, bestStars: { ...data.bestStars } };
}

/** Which Levels the player has unlocked, and their best Stars. */
export interface Progression {
  /** Record a finished Run: unlocks the next Level and keeps the Level's best Stars. Saves straight away. */
  recordRun(levelId: string, result: RunResult): void;
  /** The most Stars earned on a Level so far; 0 if it hasn't been cleared. */
  bestStars(levelId: string): number;
  isUnlocked(levelId: string): boolean;
  /** The Level Play opens: the highest unlocked one. */
  playLevel(): string;
  /** The Level after `levelId`, when it is unlocked. */
  nextLevel(levelId: string): string | undefined;
  /** Forget all progress, here and in the store. */
  reset(): void;
}

/**
 * Progression over Levels unlocked in `levelOrder`: the first is always unlocked, and clearing one unlocks the next.
 * Clearing is what unlocks, so it is worked out from the saved best Stars rather than saved separately.
 */
export function createProgression(levelOrder: readonly string[], store: ProgressStore): Progression {
  if (levelOrder.length === 0) throw new Error("Progression needs at least one Level");
  let bestStars: Record<string, number> = store.load()?.bestStars ?? {};

  const cleared = (levelId: string) => Object.hasOwn(bestStars, levelId);
  const starsOn = (levelId: string) => bestStars[levelId] ?? 0;
  const isUnlocked = (levelId: string) => {
    const index = levelOrder.indexOf(levelId);
    return index === 0 || (index > 0 && cleared(levelOrder[index - 1]!));
  };

  return {
    recordRun(levelId, result) {
      // Finishing clears the Level even with 0 Stars, so the first finish is always saved.
      if (cleared(levelId) && result.stars <= starsOn(levelId)) return;
      bestStars = { ...bestStars, [levelId]: result.stars };
      store.save({ version: SAVE_VERSION, bestStars });
    },
    bestStars: starsOn,
    isUnlocked,
    playLevel: () => [...levelOrder].reverse().find(isUnlocked)!,
    nextLevel(levelId) {
      const next = levelOrder[levelOrder.indexOf(levelId) + 1];
      return levelOrder.includes(levelId) && next !== undefined && isUnlocked(next) ? next : undefined;
    },
    reset() {
      bestStars = {};
      store.clear();
    },
  };
}
