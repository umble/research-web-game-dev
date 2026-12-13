import type { Level } from "../core/level";
import { devLevel } from "./devLevel";

/** Every shipped Level, for checking. */
export const levels: readonly Level[] = [devLevel];
