-- Ezy's Quest: each fitness session remembers the weekly target it was sent against. Coins follow the share of
-- that target Ezy reached, so raising a target later does not change coins already earned.
-- Sessions from before this file keep no target and are measured against the challenge's current one.
-- Run once in the Supabase SQL Editor. Safe to run again.

alter table public.challenge_submissions add column if not exists target numeric;

-- The child never chooses the target: copy it from the challenge.
create or replace function public.set_submission_target() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select target into new.target from public.challenges
   where id = new.challenge_id and family_id = new.family_id;
  return new;
end $$;

drop trigger if exists submission_target on public.challenge_submissions;
create trigger submission_target before insert on public.challenge_submissions
for each row execute function public.set_submission_target();
