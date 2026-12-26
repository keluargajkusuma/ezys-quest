-- Ezy's Quest: everything before 1 January 2027 (Jakarta time) is a trial.
-- The app leaves trial days out from that day on. This lets Ezy buy an item again that was already bought
-- in the trial: an item can be bought once in the trial and once in the real game.
-- Nothing is deleted. Run once in the Supabase SQL Editor before 1 January 2027. Safe to run again.

alter table public.purchases drop constraint if exists purchases_child_id_item_id_key;
create unique index if not exists purchases_once_per_season
  on public.purchases (child_id, item_id, (created_at >= timestamptz '2027-01-01 00:00:00+07'));
