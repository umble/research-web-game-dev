import { version } from "../package.json";

/** The game's version, read from package.json at build time so it has one source of truth. Bumped by each release PR. */
export const appVersion: string = version;
