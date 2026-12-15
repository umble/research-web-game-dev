import { describe, expect, it } from "vitest";
import { releaseTagProblem } from "./check-release-tag.mjs";

describe("checking a release tag against the package version", () => {
  it("accepts a tag that is v followed by the package version", () => {
    expect(releaseTagProblem("v0.1.1", "0.1.1")).toBeNull();
    expect(releaseTagProblem("v1.0.0-beta.2", "1.0.0-beta.2")).toBeNull();
  });

  it("rejects a tag for a different version, naming both", () => {
    const problem = releaseTagProblem("v0.2.0", "0.1.1");
    expect(problem).toContain("v0.2.0");
    expect(problem).toContain("0.1.1");
  });

  it("rejects a tag without the leading v", () => {
    expect(releaseTagProblem("0.1.1", "0.1.1")).toContain("v0.1.1");
  });

  it("rejects a version that only starts the same", () => {
    expect(releaseTagProblem("v0.1.10", "0.1.1")).not.toBeNull();
    expect(releaseTagProblem("v0.1.1", "0.1.10")).not.toBeNull();
  });

  it("rejects a missing tag", () => {
    expect(releaseTagProblem("", "0.1.1")).not.toBeNull();
  });
});
