import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/auth/redirect";

describe("safeNextPath (open-redirect guard)", () => {
  it.each([
    ["/", "/"],
    ["/contests", "/contests"],
    ["/contests/12?tab=results", "/contests/12?tab=results"],
    ["/profile/ollie#top", "/profile/ollie#top"],
  ])("allows same-origin path %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    ["https://evil.com", "absolute URL"],
    ["http://evil.com/contests", "absolute http URL"],
    ["//evil.com", "protocol-relative URL"],
    ["/\\evil.com", "backslash trick"],
    ["javascript:alert(1)", "javascript: URL"],
    ["contests", "relative path without leading slash"],
    ["/\u0000//evil.com", "control characters"],
    ["/\t/evil.com", "tab injection"],
  ])("rejects %s (%s)", (input) => {
    expect(safeNextPath(input)).toBe("/");
  });

  it("uses the fallback for empty input", () => {
    expect(safeNextPath(null, "/contests")).toBe("/contests");
    expect(safeNextPath(undefined, "/contests")).toBe("/contests");
    expect(safeNextPath("", "/contests")).toBe("/contests");
  });
});
