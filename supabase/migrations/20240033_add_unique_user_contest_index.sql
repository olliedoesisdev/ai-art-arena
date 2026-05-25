-- Migration 20240033: Add unique index on (user_id, contest_id) for authenticated votes
--
-- This migration was applied separately after 20240032 due to a mid-migration
-- failure during the revert-to-one-vote rollout. The index ensures that
-- authenticated users cannot cast more than one vote per contest at the
-- database level, independent of application-layer checks.
--
-- The index is partial (WHERE user_id IS NOT NULL) so it only covers
-- authenticated votes; anonymous votes are deduplicated by idx_votes_unique_ip_contest.

CREATE UNIQUE INDEX IF NOT EXISTS idx_votes_unique_user_contest
  ON votes (user_id, contest_id)
  WHERE user_id IS NOT NULL;
