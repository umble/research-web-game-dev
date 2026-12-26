import { describe, expect, it } from "vitest";
import { graphicsOptions } from "./graphics";

describe("graphics quality", () => {
  it("high has shadows and full resolution, up to 2 device pixels per pixel", () => {
    expect(graphicsOptions("high", 1)).toEqual({ shadows: true, pixelRatio: 1 });
    expect(graphicsOptions("high", 3)).toEqual({ shadows: true, pixelRatio: 2 });
  });

  it("low has no shadows and a lower resolution", () => {
    const low = graphicsOptions("low", 2);
    expect(low.shadows).toBe(false);
    expect(low.pixelRatio).toBeLessThan(graphicsOptions("high", 2).pixelRatio);
  });
});
