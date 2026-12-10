import { describe, expect, it } from "vitest";
import { describeRequestError } from "./request-errors";

describe("describeRequestError", () => {
  it("returns the trimmed error message", () => {
    expect(describeRequestError(new Error("  GitLab said no  "), "fallback")).toBe("GitLab said no");
  });

  it.each([
    ["a non-Error value", "oops"],
    ["an empty message", new Error("   ")],
    ["a generic network failure", new TypeError("fetch failed")],
    ["a browser network failure", new TypeError("Failed to fetch")],
  ])("falls back for %s", (_label, error) => {
    expect(describeRequestError(error, "fallback")).toBe("fallback");
  });
});
