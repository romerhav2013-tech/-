-- Step-by-step instructions and the success rule of each drill.
-- Paid content: they sit next to description and tips in public.drills, so the existing
-- row level security covers them. The public drill_teasers view lists its columns by name
-- and does not change.
alter table public.drills
  add column if not exists steps jsonb,
  add column if not exists success jsonb;
