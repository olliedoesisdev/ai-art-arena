-- Add 'preview' as a valid contest status
-- Preview: artworks visible, voting disabled, countdown to start_date shown

ALTER TABLE contests DROP CONSTRAINT IF EXISTS contests_status_check;

ALTER TABLE contests ADD CONSTRAINT contests_status_check
  CHECK (status IN ('upcoming', 'preview', 'active', 'archived'));
