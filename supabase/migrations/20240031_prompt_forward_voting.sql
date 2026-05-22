-- Migration: prompt-forward voting
-- Adds a second voting axis: "did this image nail the prompt?"
-- Separate from the main vote_count to keep the two signals distinct.
-- A voter can cast one prompt-vote per artwork (regardless of their main vote status).
--
-- Design decision: prompt_votes is a junction table (not just a counter) so we can
-- enforce one-per-user/IP at the DB level without a separate Redis key.
-- The RPC is SECURITY DEFINER + SET search_path to prevent privilege escalation.

-- 1. Add prompt_score counter to artworks (denormalised, maintained by RPC)
ALTER TABLE artworks
  ADD COLUMN IF NOT EXISTS prompt_score INTEGER NOT NULL DEFAULT 0
    CHECK (prompt_score >= 0);

-- 2. Junction table: one prompt-vote per (artwork, ip_hash) pair
--    user_id is nullable — anonymous voters allowed, same as main votes.
CREATE TABLE IF NOT EXISTS prompt_votes (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  artwork_id  UUID NOT NULL REFERENCES artworks(id) ON DELETE CASCADE,
  contest_id  UUID NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_hash     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unique constraint: one prompt-vote per IP per artwork
CREATE UNIQUE INDEX IF NOT EXISTS idx_prompt_votes_unique_ip_artwork
  ON prompt_votes(ip_hash, artwork_id);

-- Unique constraint: one prompt-vote per authenticated user per artwork
CREATE UNIQUE INDEX IF NOT EXISTS idx_prompt_votes_unique_user_artwork
  ON prompt_votes(user_id, artwork_id)
  WHERE user_id IS NOT NULL;

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_prompt_votes_artwork_id
  ON prompt_votes(artwork_id);

CREATE INDEX IF NOT EXISTS idx_prompt_votes_contest_id
  ON prompt_votes(contest_id);

-- 3. RLS on prompt_votes
ALTER TABLE prompt_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "prompt_votes_insert_own" ON prompt_votes
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "prompt_votes_select_own" ON prompt_votes
  FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

-- 4. Atomic RPC: submit_prompt_vote
--    Derives contest_id from artwork_id. Returns success flag + updated score.
--    One prompt-vote per IP per artwork — separate from main vote dedup.
DROP FUNCTION IF EXISTS submit_prompt_vote(UUID, UUID, TEXT);

CREATE OR REPLACE FUNCTION submit_prompt_vote(
  p_artwork_id UUID,
  p_user_id    UUID DEFAULT NULL,
  p_ip_hash    TEXT DEFAULT ''
)
RETURNS TABLE (
  success       BOOLEAN,
  error_code    TEXT,
  prompt_score  INTEGER,
  contest_id    UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_contest_id  UUID;
  v_status      TEXT;
  v_score       INTEGER;
BEGIN
  -- Resolve artwork → contest, check it exists and is active
  SELECT a.contest_id, c.status
    INTO v_contest_id, v_status
    FROM artworks a
    JOIN contests c ON c.id = a.contest_id
   WHERE a.id = p_artwork_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 'ARTWORK_NOT_FOUND'::TEXT, 0, NULL::UUID;
    RETURN;
  END IF;

  IF v_status <> 'active' THEN
    RETURN QUERY SELECT FALSE, 'CONTEST_NOT_ACTIVE'::TEXT, 0, v_contest_id;
    RETURN;
  END IF;

  -- Duplicate check: IP already prompt-voted this artwork?
  IF EXISTS (
    SELECT 1 FROM prompt_votes pv
     WHERE pv.artwork_id = p_artwork_id
       AND pv.ip_hash = p_ip_hash
  ) THEN
    RETURN QUERY SELECT FALSE, 'ALREADY_PROMPT_VOTED'::TEXT, 0, v_contest_id;
    RETURN;
  END IF;

  -- Duplicate check: authenticated user already prompt-voted this artwork?
  IF p_user_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM prompt_votes pv
     WHERE pv.artwork_id = p_artwork_id
       AND pv.user_id = p_user_id
  ) THEN
    RETURN QUERY SELECT FALSE, 'ALREADY_PROMPT_VOTED'::TEXT, 0, v_contest_id;
    RETURN;
  END IF;

  -- Insert prompt-vote row
  INSERT INTO prompt_votes (artwork_id, contest_id, user_id, ip_hash)
    VALUES (p_artwork_id, v_contest_id, p_user_id, p_ip_hash);

  -- Increment denormalised counter
  UPDATE artworks AS aw
     SET prompt_score = aw.prompt_score + 1
   WHERE aw.id = p_artwork_id
  RETURNING aw.prompt_score INTO v_score;

  RETURN QUERY SELECT TRUE, NULL::TEXT, v_score, v_contest_id;
END;
$$;
