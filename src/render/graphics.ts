import type { GraphicsQuality } from "../core/settings";

/** The most device pixels per CSS pixel the game renders at; more costs a lot for little gain. */
const MAX_PIXEL_RATIO = 2;
/** Low quality renders at this share of the high-quality resolution. */
const LOW_RESOLUTION_SCALE = 0.6;

/** What the renderer does at a graphics quality. */
export interface GraphicsOptions {
  shadows: boolean;
  pixelRatio: number;
}

/** The renderer options for `quality` on a screen with `devicePixelRatio`. */
export function graphicsOptions(quality: GraphicsQuality, devicePixelRatio: number): GraphicsOptions {
  const full = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
  return quality === "high" ? { shadows: true, pixelRatio: full } : { shadows: false, pixelRatio: full * LOW_RESOLUTION_SCALE };
}
