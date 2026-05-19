-- Add FK from artworks.submitted_by to public.users so PostgREST can resolve
-- the submitter join in contest pages. Without this, the entire artworks query
-- returns null and contest pages show 0 artworks.
ALTER TABLE artworks
  ADD CONSTRAINT fk_artworks_submitted_by
  FOREIGN KEY (submitted_by) REFERENCES public.users(id)
  ON DELETE SET NULL;
