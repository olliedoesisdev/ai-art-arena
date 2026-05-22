import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { authRateLimit } from "@/lib/ratelimit";
import { getClientIP, hashIP } from "@/lib/utils";
import { z } from "zod";

const ArtistApplicationSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(254),
  location: z.union([z.string().max(100), z.literal("")]).optional(),
  artist_bio: z.string().min(20).max(1000),
  art_style: z.string().min(5).max(200),
  primary_tools: z.array(z.string()).min(1).max(10),
  years_using_ai: z.string().max(50),
  portfolio_url: z.union([z.string().url(), z.literal("")]).optional(),
  social_handle: z.union([z.string().max(100), z.literal("")]).optional(),
  submission_title: z.string().min(1).max(100),
  submission_prompt: z.string().min(10).max(1000),
  submission_image_url: z.string().url(),
  submission_image_path: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  logger.info({ requestId }, "POST /api/v1/artist-application received");

  const ipHash = hashIP(getClientIP(request) ?? "unknown");
  const { success: rateLimitOk } = await authRateLimit.limit(`application:${ipHash}`);
  if (!rateLimitOk) {
    return jsonResponse(requestId, { error: "Too many requests. Please try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(requestId, { error: "Invalid JSON" }, { status: 400 });
  }

  const result = ArtistApplicationSchema.safeParse(body);
  if (!result.success) {
    return jsonResponse(requestId, { error: "Invalid input", details: result.error.issues }, { status: 400 });
  }

  const data = result.data;
  const supabase = createAdminClient();

  // Check for duplicate application from same email
  const { data: existing } = await supabase
    .from("artist_applications")
    .select("id, status")
    .eq("email", data.email)
    .maybeSingle();

  if (existing) {
    if (existing.status === "pending" || existing.status === "approved") {
      return jsonResponse(
        requestId,
        { error: "An application from this email is already under review." },
        { status: 409 }
      );
    }
    // Allow re-application if previously rejected or waitlisted
  }

  const { error: insertError } = await supabase.from("artist_applications").insert({
    name: data.name,
    email: data.email,
    location: data.location || null,
    artist_bio: data.artist_bio,
    art_style: data.art_style,
    primary_tools: data.primary_tools,
    years_using_ai: data.years_using_ai,
    portfolio_url: data.portfolio_url || null,
    social_handle: data.social_handle || null,
    submission_title: data.submission_title,
    submission_prompt: data.submission_prompt,
    submission_image_url: data.submission_image_url,
    submission_image_path: data.submission_image_path,
    status: "pending",
  });

  if (insertError) {
    logger.error({ requestId, error: insertError }, "artist application insert failed");
    return jsonResponse(requestId, { error: "Failed to submit application" }, { status: 500 });
  }

  logger.info({ requestId }, "POST /api/v1/artist-application 201");
  return jsonResponse(requestId, { success: true }, { status: 201 });
}
