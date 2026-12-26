/** Something the game keeps between sessions, such as progress or settings. */
export interface Store<T> {
  /** The saved value, or undefined when there is none (or it can't be read). */
  load(): T | undefined;
  /** Replace the saved value with `value`. */
  save(value: T): void;
  /** Forget the saved value. */
  clear(): void;
}

/** The part of the browser's `Storage` (such as `localStorage`) that browser stores use. */
export type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** A Store that lives only as long as the object, optionally starting from `initial`. `copy` keeps callers from changing what is kept. */
export function memoryStore<T>(copy: (value: T) => T, initial?: T): Store<T> {
  let saved = initial && copy(initial);
  return {
    load: () => saved && copy(saved),
    save(value) {
      saved = copy(value);
    },
    clear() {
      saved = undefined;
    },
  };
}

/**
 * A Store kept as JSON under `key` in browser storage, so it survives a page reload.
 * `parse` turns what was read back into a value, or undefined when it isn't one this game understands.
 * Storage that is blocked or full never stops the game: the value just isn't kept.
 */
export function browserStore<T>(storage: KeyValueStorage, key: string, parse: (value: unknown) => T | undefined): Store<T> {
  return {
    load() {
      try {
        const raw = storage.getItem(key);
        return raw === null ? undefined : parse(JSON.parse(raw));
      } catch {
        return undefined;
      }
    },
    save(value) {
      try {
        storage.setItem(key, JSON.stringify(value));
      } catch {
        // Not saved; the game carries on.
      }
    },
    clear() {
      try {
        storage.removeItem(key);
      } catch {
        // Nothing to clear that we can reach.
      }
    },
  };
}
