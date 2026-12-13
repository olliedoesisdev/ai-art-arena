import { describe, expect, it } from "vitest";
import { contestSchema, profileSchema, reviewSchema, submissionSchema, voteSchema } from "@/lib/validators";

const uuid = "123e4567-e89b-12d3-a456-426614174000";

describe("voteSchema", () => {
  it("accepts a UUID entry id", () => {
    expect(voteSchema.safeParse({ entryId: uuid }).success).toBe(true);
  });

  it.each([{}, { entryId: "" }, { entryId: "not-a-uuid" }, { entryId: 42 }])("rejects %j", (input) => {
    expect(voteSchema.safeParse(input).success).toBe(false);
  });

  it("drops unknown keys such as a client-supplied user id", () => {
    const result = voteSchema.safeParse({ entryId: uuid, userId: uuid });
    expect(result.success && "userId" in result.data).toBe(false);
  });
});

describe("submissionSchema", () => {
  it("trims the title and turns an empty description into null", () => {
    const result = submissionSchema.safeParse({ contestNumber: "3", title: "  Dusk  ", description: "  " });
    expect(result.success && result.data).toEqual({ contestNumber: 3, title: "Dusk", description: null });
  });

  it("rejects an empty title and an over-long one", () => {
    expect(submissionSchema.safeParse({ contestNumber: 1, title: "   " }).success).toBe(false);
    expect(submissionSchema.safeParse({ contestNumber: 1, title: "x".repeat(101) }).success).toBe(false);
  });

  it("rejects a non-positive contest number", () => {
    expect(submissionSchema.safeParse({ contestNumber: 0, title: "A" }).success).toBe(false);
  });
});

describe("profileSchema", () => {
  const base = { displayName: "", bio: "", websiteUrl: "", isPublic: true };

  it("accepts empty optional fields as null", () => {
    const result = profileSchema.safeParse(base);
    expect(result.success && result.data).toEqual({ displayName: null, bio: null, websiteUrl: null, isPublic: true });
  });

  it.each(["javascript:alert(1)", "http://example.com", "data:text/html,hi", "https://exa mple.com"])(
    "rejects unsafe website %s",
    (websiteUrl) => {
      expect(profileSchema.safeParse({ ...base, websiteUrl }).success).toBe(false);
    },
  );

  it("accepts an https website", () => {
    expect(profileSchema.safeParse({ ...base, websiteUrl: "https://example.com/me" }).success).toBe(true);
  });

  it("caps bio at 300 characters", () => {
    expect(profileSchema.safeParse({ ...base, bio: "x".repeat(301) }).success).toBe(false);
  });
});

describe("contestSchema", () => {
  const valid = {
    contestNumber: "1",
    title: "Neon",
    description: "",
    contestType: "photo",
    theme: "",
    themeDescription: "",
    submissionsOpenAt: "2026-12-01T00:00:00.000Z",
    startDate: "2026-12-10T00:00:00.000Z",
    endDate: "2026-12-12T00:00:00.000Z",
    maxEntriesPerUser: "1",
    maxEntries: null,
    published: false,
  };

  it("accepts a valid contest", () => {
    expect(contestSchema.safeParse(valid).success).toBe(true);
  });

  it("requires voting to close after it opens", () => {
    const result = contestSchema.safeParse({ ...valid, endDate: valid.startDate });
    expect(result.success).toBe(false);
  });

  it("requires submissions to open before voting", () => {
    const result = contestSchema.safeParse({ ...valid, submissionsOpenAt: valid.startDate });
    expect(result.success).toBe(false);
  });

  it("rejects dates without a time zone", () => {
    expect(contestSchema.safeParse({ ...valid, startDate: "2026-12-10T00:00" }).success).toBe(false);
  });

  it("rejects an unknown contest type", () => {
    expect(contestSchema.safeParse({ ...valid, contestType: "video" }).success).toBe(false);
  });
});

describe("reviewSchema", () => {
  it("accepts approve and reject decisions", () => {
    expect(reviewSchema.safeParse({ entryId: uuid, decision: "approve" }).success).toBe(true);
    expect(reviewSchema.safeParse({ entryId: uuid, decision: "reject", reason: "Off theme" }).success).toBe(true);
  });

  it("rejects any other decision", () => {
    expect(reviewSchema.safeParse({ entryId: uuid, decision: "publish" }).success).toBe(false);
  });
});
