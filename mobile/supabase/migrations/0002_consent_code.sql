-- Parental consent by emailed code.
-- The parent receives a 6-digit code by email and gives it to the child, who types it in the
-- app. This works on the default *.supabase.co domain, which can't serve an HTML page.
-- Only a salted SHA-256 of the code is stored, and wrong guesses are counted.
alter table public.parental_consents
  add column if not exists code_hash text,
  add column if not exists attempts  int not null default 0;
