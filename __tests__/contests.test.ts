import { describe, expect, it } from "vitest";
import { parseContestNumber, submissionsOpen, toPhase } from "@/lib/contests";
import { paths } from "@/lib/urls";

describe("parseContestNumber", () => {
  it.each([
    ["1", 1],
    ["42", 42],
  ])("parses %s", (raw, expected) => {
    expect(parseContestNumber(raw)).toBe(expected);
  });

  it.each(["0", "-1", "1.5", "1e3", "abc", "", " 1", "1234567890", "%31"])("rejects %j", (raw) => {
    expect(parseContestNumber(raw)).toBeNull();
  });
});

describe("toPhase", () => {
  it("passes known phases through and treats anything else as draft", () => {
    expect(toPhase("active")).toBe("active");
    expect(toPhase("archived")).toBe("archived");
    expect(toPhase(null)).toBe("draft");
    expect(toPhase("status")).toBe("draft");
  });
});

describe("submissionsOpen (mirrors the entries_insert RLS window)", () => {
  const now = new Date("2026-12-05T12:00:00Z");
  const contest = {
    publishedAt: "2026-12-01T00:00:00Z",
    submissionsOpenAt: "2026-12-02T00:00:00Z",
    startDate: "2026-12-10T00:00:00Z",
  };

  it("is open inside the window", () => {
    expect(submissionsOpen(contest, now)).toBe(true);
  });

  it("is closed for drafts and future publishes", () => {
    expect(submissionsOpen({ ...contest, publishedAt: null }, now)).toBe(false);
    expect(submissionsOpen({ ...contest, publishedAt: "2026-12-06T00:00:00Z" }, now)).toBe(false);
  });

  it("is closed for admin-curated contests", () => {
    expect(submissionsOpen({ ...contest, submissionsOpenAt: null }, now)).toBe(false);
  });

  it("closes the moment voting opens", () => {
    expect(submissionsOpen(contest, new Date(contest.startDate))).toBe(false);
  });
});

describe("paths", () => {
  it("builds contest and entry URLs from numbers and ids", () => {
    expect(paths.contest(7)).toBe("/contests/7");
    expect(paths.contestSubmit(7)).toBe("/contests/7/submit");
    expect(paths.entry("abc")).toBe("/entries/abc");
  });

  it("encodes the sign-in return path", () => {
    expect(paths.signIn("/contests/7?x=1")).toBe("/signin?next=%2Fcontests%2F7%3Fx%3D1");
  });
});
