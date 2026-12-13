// Shared with client components, so this file must not import sharp.

/** Vercel caps function request bodies at 4.5 MB, so uploads stop just under it. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp";
