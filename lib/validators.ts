import { z } from "zod";

/*
 * Input schemas for every server action. Limits mirror the CHECK constraints in
 * the baseline migration so users get a clear message before the database
 * rejects anything; the database remains the final authority.
 */

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional()
    .transform((value) => value ?? null);

// ── Voting ──────────────────────────────────────────────────────────────────

export const voteSchema = z.object({
  entryId: z.uuid("Invalid entry"),
});

// ── Submissions ─────────────────────────────────────────────────────────────

export const submissionSchema = z.object({
  contestNumber: z.coerce.number().int().positive(),
  title: z.string().trim().min(1, "Give your entry a title").max(100, "Title is too long (100 max)"),
  description: optionalText(500),
});

export const withdrawSchema = z.object({
  entryId: z.uuid(),
});

// ── Profiles ────────────────────────────────────────────────────────────────

export const profileSchema = z.object({
  displayName: optionalText(50),
  bio: optionalText(300),
  websiteUrl: z
    .string()
    .trim()
    .max(200, "Website is too long")
    .refine((value) => value === "" || /^https:\/\/[^\s<>"']+$/.test(value), "Website must start with https://")
    .transform((value) => (value === "" ? null : value)),
  isPublic: z.boolean(),
});

// ── Admin: contests ─────────────────────────────────────────────────────────

const isoDate = z.iso.datetime({ offset: true, message: "Pick a date and time" });

export const contestSchema = z
  .object({
    contestNumber: z.coerce.number().int().positive("Contest number must be positive"),
    title: z.string().trim().min(1, "Title is required").max(120),
    description: optionalText(2000),
    contestType: z.enum(["ai_art", "photo"]),
    theme: optionalText(80),
    themeDescription: optionalText(1000),
    submissionsOpenAt: isoDate.nullable(),
    startDate: isoDate,
    endDate: isoDate,
    maxEntriesPerUser: z.coerce.number().int().min(1).max(10),
    maxEntries: z.coerce.number().int().positive().nullable(),
    published: z.boolean(),
  })
  .refine((c) => new Date(c.endDate) > new Date(c.startDate), {
    path: ["endDate"],
    message: "Voting must close after it opens",
  })
  .refine((c) => !c.submissionsOpenAt || new Date(c.submissionsOpenAt) < new Date(c.startDate), {
    path: ["submissionsOpenAt"],
    message: "Submissions must open before voting starts",
  });

export type ContestInput = z.infer<typeof contestSchema>;

// ── Admin: entries ──────────────────────────────────────────────────────────

export const reviewSchema = z.discriminatedUnion("decision", [
  z.object({ entryId: z.uuid(), decision: z.literal("approve") }),
  z.object({ entryId: z.uuid(), decision: z.literal("reject"), reason: optionalText(500) }),
]);

export const adminEntrySchema = z.object({
  contestNumber: z.coerce.number().int().positive(),
  title: z.string().trim().min(1, "Title is required").max(100),
  description: optionalText(500),
});

export const deleteEntrySchema = z.object({
  entryId: z.uuid(),
});
