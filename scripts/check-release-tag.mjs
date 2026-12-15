// Checks that a release tag names the version in package.json, so the version the game
// shows is the version that was released. Used by the deploy workflow:
//   node scripts/check-release-tag.mjs <tag>
// Exits non-zero with a message when they don't match.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Why `tag` is not the release tag for package version `version`, or null if it is.
 * @param {string} tag
 * @param {string} version
 * @returns {string | null}
 */
export function releaseTagProblem(tag, version) {
  const expected = `v${version}`;
  if (tag === expected) return null;
  if (!tag) return `No release tag given; expected "${expected}" for package.json version ${version}.`;
  return `Release tag "${tag}" doesn't match package.json version ${version}: expected the tag "${expected}". Bump the version in package.json, or tag the release to match.`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tag = process.argv[2] ?? "";
  const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const problem = releaseTagProblem(tag, version);
  if (problem) {
    console.error(problem);
    process.exit(1);
  }
  console.log(`Release tag ${tag} matches package.json version ${version}.`);
}
