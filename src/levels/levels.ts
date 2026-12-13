import type { Level } from "../core/level";
import { devLevel } from "./devLevel";

/** Every shipped Level, in unlock order: clearing one unlocks the next. */
export const levels: readonly Level[] = [devLevel];

/** Level ids in unlock order, for Progression. */
export const levelOrder: readonly string[] = levels.map((level) => level.id);

export function levelById(id: string): Level {
  const level = levels.find((l) => l.id === id);
  if (!level) throw new Error(`No Level with id "${id}"`);
  return level;
}
