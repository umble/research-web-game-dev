import { defineConfig } from "vite";

export default defineConfig({
  // Relative asset URLs, so the built game works from any sub-path, such as GitHub Pages'
  // /research-web-game-dev/, as well as from a site root. The dev server is unaffected.
  base: "./",
});
