-- Migration: add username column, enforce login for comments
-- username: unique @handle, URL-safe, required after signup
-- display_name: optional real name shown instead of username if set
-- comments: require user_id (no more anonymous comments)

-- 1. Add username column (nullable initially so existing users aren't broken)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS username TEXT;

-- 2. Unique index on username (case-insensitive)
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower
  ON public.users (LOWER(username))
  WHERE username IS NOT NULL;

-- 3. Enforce URL-safe username format: letters, numbers, underscores, hyphens, 3-30 chars
ALTER TABLE public.users
  ADD CONSTRAINT username_format
  CHECK (username IS NULL OR username ~ '^[a-zA-Z0-9_-]{3,30}$');

-- 4. Comments: make user_id required going forward
--    Existing anonymous comments keep their rows but new inserts require user_id.
--    We enforce this at the API layer, not with a NOT NULL constraint,
--    so we don't break existing data.

-- 5. Add index for profile lookups by username
CREATE INDEX IF NOT EXISTS idx_users_username
  ON public.users (username);
