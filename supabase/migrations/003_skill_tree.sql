-- Ezy's Quest: skill tree of 20 skills, growing out from the centre. Outer skills can only be unlocked
-- after the skills they need reach a paid level. Skills Ezy already unlocked stay unlocked.
-- Run once in the Supabase SQL Editor after 002_profile.sql. Safe to run again.

-- A skill can need several skills at once, from different branches.
alter table public.game_items drop column if exists requires;
alter table public.game_items add column requires text[];

-- The 20 skills of the tree and their level ups (generated from src/lib/items.ts).
insert into public.game_items (id, kind, name, price, requires) values
  ('skill-spark', 'skill', 'Hero Spark', 50, null),
  ('skill-spark@2', 'skill', 'Hero Spark Lv 2', 100, null),
  ('skill-spark@3', 'skill', 'Hero Spark Lv 3', 200, null),
  ('skill-spark@4', 'skill', 'Hero Spark Lv 4', 350, null),
  ('skill-spark@5', 'skill', 'Hero Spark Lv 5', 500, null),
  ('skill-eagle', 'skill', 'Eagle Eye', 100, array['skill-spark']),
  ('skill-eagle@2', 'skill', 'Eagle Eye Lv 2', 100, null),
  ('skill-eagle@3', 'skill', 'Eagle Eye Lv 3', 200, null),
  ('skill-eagle@4', 'skill', 'Eagle Eye Lv 4', 350, null),
  ('skill-eagle@5', 'skill', 'Eagle Eye Lv 5', 500, null),
  ('skill-guard', 'skill', 'Streak Guard', 120, array['skill-spark']),
  ('skill-guard@2', 'skill', 'Streak Guard Lv 2', 100, null),
  ('skill-guard@3', 'skill', 'Streak Guard Lv 3', 200, null),
  ('skill-guard@4', 'skill', 'Streak Guard Lv 4', 350, null),
  ('skill-guard@5', 'skill', 'Streak Guard Lv 5', 500, null),
  ('skill-iron', 'skill', 'Iron Muscle', 150, array['skill-spark']),
  ('skill-iron@2', 'skill', 'Iron Muscle Lv 2', 100, null),
  ('skill-iron@3', 'skill', 'Iron Muscle Lv 3', 200, null),
  ('skill-iron@4', 'skill', 'Iron Muscle Lv 4', 350, null),
  ('skill-iron@5', 'skill', 'Iron Muscle Lv 5', 500, null),
  ('skill-numbers', 'skill', 'Number Ninja', 200, array['skill-eagle@2']),
  ('skill-numbers@2', 'skill', 'Number Ninja Lv 2', 100, null),
  ('skill-numbers@3', 'skill', 'Number Ninja Lv 3', 200, null),
  ('skill-numbers@4', 'skill', 'Number Ninja Lv 4', 350, null),
  ('skill-numbers@5', 'skill', 'Number Ninja Lv 5', 500, null),
  ('skill-words', 'skill', 'Word Wizard', 200, array['skill-eagle@2']),
  ('skill-words@2', 'skill', 'Word Wizard Lv 2', 100, null),
  ('skill-words@3', 'skill', 'Word Wizard Lv 3', 200, null),
  ('skill-words@4', 'skill', 'Word Wizard Lv 4', 350, null),
  ('skill-words@5', 'skill', 'Word Wizard Lv 5', 500, null),
  ('skill-golden', 'skill', 'Golden Touch', 200, array['skill-guard@2']),
  ('skill-golden@2', 'skill', 'Golden Touch Lv 2', 100, null),
  ('skill-golden@3', 'skill', 'Golden Touch Lv 3', 200, null),
  ('skill-golden@4', 'skill', 'Golden Touch Lv 4', 350, null),
  ('skill-golden@5', 'skill', 'Golden Touch Lv 5', 500, null),
  ('skill-treasure', 'skill', 'Treasure Hunter', 200, array['skill-guard@2']),
  ('skill-treasure@2', 'skill', 'Treasure Hunter Lv 2', 100, null),
  ('skill-treasure@3', 'skill', 'Treasure Hunter Lv 3', 200, null),
  ('skill-treasure@4', 'skill', 'Treasure Hunter Lv 4', 350, null),
  ('skill-treasure@5', 'skill', 'Treasure Hunter Lv 5', 500, null),
  ('skill-power', 'skill', 'Power Strike', 200, array['skill-iron@2']),
  ('skill-power@2', 'skill', 'Power Strike Lv 2', 100, null),
  ('skill-power@3', 'skill', 'Power Strike Lv 3', 200, null),
  ('skill-power@4', 'skill', 'Power Strike Lv 4', 350, null),
  ('skill-power@5', 'skill', 'Power Strike Lv 5', 500, null),
  ('skill-endurance', 'skill', 'Endurance', 200, array['skill-iron@2']),
  ('skill-endurance@2', 'skill', 'Endurance Lv 2', 100, null),
  ('skill-endurance@3', 'skill', 'Endurance Lv 3', 200, null),
  ('skill-endurance@4', 'skill', 'Endurance Lv 4', 350, null),
  ('skill-endurance@5', 'skill', 'Endurance Lv 5', 500, null),
  ('skill-second', 'skill', 'Second Chance', 400, array['skill-numbers@3', 'skill-endurance@3']),
  ('skill-second@2', 'skill', 'Second Chance Lv 2', 100, null),
  ('skill-second@3', 'skill', 'Second Chance Lv 3', 200, null),
  ('skill-second@4', 'skill', 'Second Chance Lv 4', 350, null),
  ('skill-second@5', 'skill', 'Second Chance Lv 5', 500, null),
  ('skill-lab', 'skill', 'Lab Genius', 300, array['skill-numbers@3']),
  ('skill-lab@2', 'skill', 'Lab Genius Lv 2', 100, null),
  ('skill-lab@3', 'skill', 'Lab Genius Lv 3', 200, null),
  ('skill-lab@4', 'skill', 'Lab Genius Lv 4', 350, null),
  ('skill-lab@5', 'skill', 'Lab Genius Lv 5', 500, null),
  ('skill-brain', 'skill', 'Brainpower', 300, array['skill-numbers@3', 'skill-words@3']),
  ('skill-brain@2', 'skill', 'Brainpower Lv 2', 100, null),
  ('skill-brain@3', 'skill', 'Brainpower Lv 3', 200, null),
  ('skill-brain@4', 'skill', 'Brainpower Lv 4', 350, null),
  ('skill-brain@5', 'skill', 'Brainpower Lv 5', 500, null),
  ('skill-quizmaster', 'skill', 'Quiz Master', 300, array['skill-words@3']),
  ('skill-quizmaster@2', 'skill', 'Quiz Master Lv 2', 100, null),
  ('skill-quizmaster@3', 'skill', 'Quiz Master Lv 3', 200, null),
  ('skill-quizmaster@4', 'skill', 'Quiz Master Lv 4', 350, null),
  ('skill-quizmaster@5', 'skill', 'Quiz Master Lv 5', 500, null),
  ('skill-zen', 'skill', 'Zen Focus', 400, array['skill-words@3', 'skill-golden@3']),
  ('skill-zen@2', 'skill', 'Zen Focus Lv 2', 100, null),
  ('skill-zen@3', 'skill', 'Zen Focus Lv 3', 200, null),
  ('skill-zen@4', 'skill', 'Zen Focus Lv 4', 350, null),
  ('skill-zen@5', 'skill', 'Zen Focus Lv 5', 500, null),
  ('skill-daily', 'skill', 'Daily Hero', 300, array['skill-golden@3']),
  ('skill-daily@2', 'skill', 'Daily Hero Lv 2', 100, null),
  ('skill-daily@3', 'skill', 'Daily Hero Lv 3', 200, null),
  ('skill-daily@4', 'skill', 'Daily Hero Lv 4', 350, null),
  ('skill-daily@5', 'skill', 'Daily Hero Lv 5', 500, null),
  ('skill-phoenix', 'skill', 'Phoenix Heart', 300, array['skill-treasure@3']),
  ('skill-phoenix@2', 'skill', 'Phoenix Heart Lv 2', 100, null),
  ('skill-phoenix@3', 'skill', 'Phoenix Heart Lv 3', 200, null),
  ('skill-phoenix@4', 'skill', 'Phoenix Heart Lv 4', 350, null),
  ('skill-phoenix@5', 'skill', 'Phoenix Heart Lv 5', 500, null),
  ('skill-battlecry', 'skill', 'Battle Cry', 400, array['skill-treasure@3', 'skill-power@3']),
  ('skill-battlecry@2', 'skill', 'Battle Cry Lv 2', 100, null),
  ('skill-battlecry@3', 'skill', 'Battle Cry Lv 3', 200, null),
  ('skill-battlecry@4', 'skill', 'Battle Cry Lv 4', 350, null),
  ('skill-battlecry@5', 'skill', 'Battle Cry Lv 5', 500, null),
  ('skill-berserker', 'skill', 'Berserker', 300, array['skill-power@3']),
  ('skill-berserker@2', 'skill', 'Berserker Lv 2', 100, null),
  ('skill-berserker@3', 'skill', 'Berserker Lv 3', 200, null),
  ('skill-berserker@4', 'skill', 'Berserker Lv 4', 350, null),
  ('skill-berserker@5', 'skill', 'Berserker Lv 5', 500, null),
  ('skill-stoneskin', 'skill', 'Stone Skin', 300, array['skill-endurance@3']),
  ('skill-stoneskin@2', 'skill', 'Stone Skin Lv 2', 100, null),
  ('skill-stoneskin@3', 'skill', 'Stone Skin Lv 3', 200, null),
  ('skill-stoneskin@4', 'skill', 'Stone Skin Lv 4', 350, null),
  ('skill-stoneskin@5', 'skill', 'Stone Skin Lv 5', 500, null)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, requires = excluded.requires;

-- Same rules as 002, plus the skill tree check.
create or replace function public.set_purchase_price() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  need text[];
begin
  select price, requires into new.price, need from public.game_items where id = new.item_id;
  if new.price is null then
    raise exception 'Item not available';
  end if;
  -- Skill tree: every skill this one needs must reach the required level first.
  if need is not null and exists (
    select 1 from unnest(need) as n(item_id)
    where not exists (select 1 from public.purchases p where p.child_id = new.child_id and p.item_id = n.item_id)
  ) then
    raise exception 'Level up every skill this one needs first';
  end if;
  -- Skill levels are bought in order: level N needs level N-1 first.
  if new.item_id ~ '^skill-[a-z]+@[0-9]$' and not exists (
    select 1 from public.purchases p
    where p.child_id = new.child_id
      and p.item_id = case when split_part(new.item_id, '@', 2) = '2' then split_part(new.item_id, '@', 1)
                           else split_part(new.item_id, '@', 1) || '@' || (split_part(new.item_id, '@', 2)::int - 1) end
  ) then
    raise exception 'Reach the level before this one first';
  end if;
  -- Gear is bought tier by tier: the next cheaper item of the same kind must be owned (free starters always are).
  if new.item_id ~ '^(armor|weapon)-' and exists (
    select 1 from public.game_items prev
    where prev.kind = (select kind from public.game_items where id = new.item_id)
      and prev.price > 0 and prev.price < new.price
      and not exists (select 1 from public.purchases p where p.child_id = new.child_id and p.item_id = prev.id)
  ) then
    raise exception 'Buy the tier before this one first';
  end if;
  return new;
end $$;

-- New fitness challenge for every family that does not have it yet: hang from a bar for 30 seconds.
insert into public.challenges (family_id, title, kind, target, xp, coins)
select f.id, 'Dead Hang', 'timed', 30, 30, 10
from public.families f
where not exists (select 1 from public.challenges c where c.family_id = f.id and c.title = 'Dead Hang');
