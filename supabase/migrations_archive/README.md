# Archived migrations (2024–2026)

These 34 files are the original migration history, kept as part of the build log. They are **not applied** to any database.

They were retired in December 2026 because they could not rebuild production: several columns, a table, and every storage bucket were created directly in the dashboard and never written down. They also contained six security defects, documented in [`docs/schema-design.md`](../../docs/schema-design.md#1-why-a-new-baseline).

The live schema starts from `supabase/migrations/*_baseline.sql`.
