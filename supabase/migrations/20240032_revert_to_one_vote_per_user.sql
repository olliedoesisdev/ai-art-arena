-- Migration 20240032: Revert to one vote per user per contest
--
-- Voting model:
--   Authenticated users  → 1 vote per contest (unique on user_id + contest_id)
--   Anonymous users      → 1 vote per IP per contest (unique on ip_hash + contest_id)
--
-- Changes:
--   1. Re-add unique constraint on (user_id, contest_id) in votes
--   2. Update system_config caps to 1
--   3. Rewrite submit_vote to enforce exactly one vote per identity per contest

-- ── 1. Re-add unique constraint on (user_id, contest_id) ─────────────────────

-- Drop the index/constraint that was removed in 20240027, recreate it
DROP INDEX IF EXISTS idx_votes_unique_user_contest;

CREATE UNIQUE INDEX IF NOT EXISTS idx_votes_unique_user_contest
  ON votes (user_id, contest_id)
  WHERE user_id IS NOT NULL;

-- The IP uniqueness index (anon lane) already exists from 20240007
CREATE UNIQUE INDEX IF NOT EXISTS idx_votes_unique_ip_contest
  ON votes (ip_hash, contest_id)
  WHERE user_id IS NULL;

-- ── 2. Update system_config ───────────────────────────────────────────────────

INSERT INTO system_config (key, value, description)
VALUES
  ('max_votes_per_user_per_contest', '1', 'Maximum votes an authenticated user may cast per contest'),
  ('max_votes_per_user_per_artwork', '1', 'Maximum votes an authenticated user may cast on a single artwork'),
  ('max_votes_per_ip_per_contest',   '1', 'Maximum votes an anonymous IP may cast per contest')
ON CONFLICT (key) DO UPDATE
  SET value       = EXCLUDED.value,
      description = EXCLUDED.description;

-- ── 3. Rewrite submit_vote ────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.submit_vote(
  p_artwork_id  UUID,
  p_user_id     UUID    DEFAULT NULL,
  p_ip_hash     TEXT    DEFAULT NULL,
  p_email_hash  TEXT    DEFAULT NULL
)
RETURNS TABLE(success boolean, error_code text, vote_count integer, contest_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_contest_id      UUID;
  v_contest_status  TEXT;
  v_vote_count      INTEGER;
  v_already_voted   INTEGER;
BEGIN
  -- Resolve contest from artwork
  SELECT a.contest_id, c.status
  INTO v_contest_id, v_contest_status
  FROM artworks a
  LEFT JOIN contests c ON c.id = a.contest_id
  WHERE a.id = p_artwork_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'ARTWORK_NOT_FOUND'::TEXT, 0, NULL::UUID;
    RETURN;
  END IF;

  IF v_contest_id IS NULL OR v_contest_status IS NULL THEN
    RETURN QUERY SELECT false, 'CONTEST_NOT_FOUND'::TEXT, 0, v_contest_id;
    RETURN;
  END IF;

  IF v_contest_status <> 'active' THEN
    RETURN QUERY SELECT false, 'CONTEST_NOT_ACTIVE'::TEXT, 0, v_contest_id;
    RETURN;
  END IF;

  -- Duplicate check: authenticated user
  IF p_user_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_already_voted
    FROM votes v
    WHERE v.user_id = p_user_id
      AND v.contest_id = v_contest_id;

    IF v_already_voted > 0 THEN
      RETURN QUERY SELECT false, 'ALREADY_VOTED'::TEXT, 0, v_contest_id;
      RETURN;
    END IF;

  -- Duplicate check: email hash (third layer for auth users who cleared cookies)
  ELSIF p_email_hash IS NOT NULL THEN
    SELECT COUNT(*) INTO v_already_voted
    FROM votes v
    WHERE v.email_hash = p_email_hash
      AND v.contest_id = v_contest_id;

    IF v_already_voted > 0 THEN
      RETURN QUERY SELECT false, 'ALREADY_VOTED'::TEXT, 0, v_contest_id;
      RETURN;
    END IF;

  ELSE
    -- Anonymous: IP check
    SELECT COUNT(*) INTO v_already_voted
    FROM votes v
    WHERE v.ip_hash = p_ip_hash
      AND v.contest_id = v_contest_id
      AND v.user_id IS NULL;

    IF v_already_voted > 0 THEN
      RETURN QUERY SELECT false, 'ALREADY_VOTED'::TEXT, 0, v_contest_id;
      RETURN;
    END IF;
  END IF;

  -- Insert vote
  INSERT INTO votes (artwork_id, contest_id, user_id, ip_hash, email_hash)
  VALUES (p_artwork_id, v_contest_id, p_user_id, p_ip_hash, p_email_hash);

  -- Bump denormalised counter
  UPDATE artworks a
  SET vote_count = a.vote_count + 1
  WHERE a.id = p_artwork_id
  RETURNING a.vote_count INTO v_vote_count;

  RETURN QUERY SELECT true, NULL::TEXT, v_vote_count, v_contest_id;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.submit_vote TO authenticated, anon;
