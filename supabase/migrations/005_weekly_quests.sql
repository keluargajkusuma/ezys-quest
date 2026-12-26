-- Ezy's Quest: weekly quests and a monthly boss.
-- Each week Ezy has 30 questions per subject (3 stages of 10), 5 fitness sessions and a special quest:
-- wear the Myobrace every day (60 coins for all 7 days).
-- A question can be tried until it is right: 4 coins on the first try, then 2, 1, 1 (XP 10, 5, 2, 1).
-- Practice quizzes outside the weekly quest give XP only. Gear and skill prices double.
-- The weekly rules start on Monday 28 December 2026. Run once in the Supabase SQL editor before merging the app update.

alter table public.quiz_attempts add column if not exists quest_week date;
alter table public.quiz_attempts add column if not exists stage int;

-- The old checks assumed 1 coin per correct answer and a fixed XP formula. Replace them.
do $$
declare c record;
begin
  for c in select conname from pg_constraint where conrelid = 'public.quiz_attempts'::regclass and contype = 'c' loop
    execute format('alter table public.quiz_attempts drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.quiz_attempts
  add constraint quiz_attempts_counts check (total between 1 and 50 and correct between 0 and total),
  -- At most 10 XP per question, plus the old 20 XP high score bonus on attempts made before the switch.
  add constraint quiz_attempts_xp check (xp between 0 and total * 10 + 20),
  -- Coins only come from weekly quest stages, at most 4 per question; older attempts keep 1 per correct answer.
  add constraint quiz_attempts_coins check (
    (stage is null and quest_week is null and coins between 0 and correct)
    or (stage is not null and coins between 0 and total * 4)
  ),
  add constraint quiz_attempts_stage check (
    (stage is null and quest_week is null)
    or (stage between 1 and 3 and quest_week is not null and extract(isodow from quest_week) = 1
        and subject in ('Maths', 'Science', 'English', 'Arabic'))
  );

-- Each stage of a week's quest can be finished once.
create unique index if not exists quiz_attempts_one_stage
  on public.quiz_attempts (child_id, quest_week, subject, stage) where stage is not null;

-- From the first weekly week on, a practice quiz pays no coins.
alter table public.quiz_attempts add constraint quiz_attempts_practice_xp_only check (
  stage is not null or created_at < '2026-12-28' or coins = 0
) not valid;

-- Myobrace: Ezy ticks each day it is worn, on that day only (Jakarta time). Parents can remove a wrong tick.
create table if not exists public.brace_days (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  child_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  unique (child_id, day)
);
alter table public.brace_days enable row level security;
drop policy if exists "family read" on public.brace_days;
create policy "family read" on public.brace_days for select using (family_id = public.my_family());
drop policy if exists "child ticks today" on public.brace_days;
create policy "child ticks today" on public.brace_days for insert
  with check (family_id = public.my_family() and child_id = auth.uid() and public.is_child()
              and day = (now() at time zone 'Asia/Jakarta')::date);
drop policy if exists "parent removes" on public.brace_days;
create policy "parent removes" on public.brace_days for delete
  using (family_id = public.my_family() and public.is_parent());

-- Every approved fitness session (the first 5 a week) pays 80 coins, so challenges show the same number.
update public.challenges set coins = 80;

-- Doubled prices, the same as src/lib/items.ts.
update public.game_items g set price = v.price from (values
  ('skill-spark', 100),
  ('skill-spark@2', 200),
  ('skill-spark@3', 400),
  ('skill-spark@4', 700),
  ('skill-spark@5', 1000),
  ('skill-eagle', 200),
  ('skill-eagle@2', 200),
  ('skill-eagle@3', 400),
  ('skill-eagle@4', 700),
  ('skill-eagle@5', 1000),
  ('skill-guard', 240),
  ('skill-guard@2', 200),
  ('skill-guard@3', 400),
  ('skill-guard@4', 700),
  ('skill-guard@5', 1000),
  ('skill-iron', 300),
  ('skill-iron@2', 200),
  ('skill-iron@3', 400),
  ('skill-iron@4', 700),
  ('skill-iron@5', 1000),
  ('skill-numbers', 400),
  ('skill-numbers@2', 200),
  ('skill-numbers@3', 400),
  ('skill-numbers@4', 700),
  ('skill-numbers@5', 1000),
  ('skill-words', 400),
  ('skill-words@2', 200),
  ('skill-words@3', 400),
  ('skill-words@4', 700),
  ('skill-words@5', 1000),
  ('skill-golden', 400),
  ('skill-golden@2', 200),
  ('skill-golden@3', 400),
  ('skill-golden@4', 700),
  ('skill-golden@5', 1000),
  ('skill-treasure', 400),
  ('skill-treasure@2', 200),
  ('skill-treasure@3', 400),
  ('skill-treasure@4', 700),
  ('skill-treasure@5', 1000),
  ('skill-power', 400),
  ('skill-power@2', 200),
  ('skill-power@3', 400),
  ('skill-power@4', 700),
  ('skill-power@5', 1000),
  ('skill-endurance', 400),
  ('skill-endurance@2', 200),
  ('skill-endurance@3', 400),
  ('skill-endurance@4', 700),
  ('skill-endurance@5', 1000),
  ('skill-second', 800),
  ('skill-second@2', 200),
  ('skill-second@3', 400),
  ('skill-second@4', 700),
  ('skill-second@5', 1000),
  ('skill-lab', 600),
  ('skill-lab@2', 200),
  ('skill-lab@3', 400),
  ('skill-lab@4', 700),
  ('skill-lab@5', 1000),
  ('skill-brain', 600),
  ('skill-brain@2', 200),
  ('skill-brain@3', 400),
  ('skill-brain@4', 700),
  ('skill-brain@5', 1000),
  ('skill-quizmaster', 600),
  ('skill-quizmaster@2', 200),
  ('skill-quizmaster@3', 400),
  ('skill-quizmaster@4', 700),
  ('skill-quizmaster@5', 1000),
  ('skill-zen', 800),
  ('skill-zen@2', 200),
  ('skill-zen@3', 400),
  ('skill-zen@4', 700),
  ('skill-zen@5', 1000),
  ('skill-daily', 600),
  ('skill-daily@2', 200),
  ('skill-daily@3', 400),
  ('skill-daily@4', 700),
  ('skill-daily@5', 1000),
  ('skill-phoenix', 600),
  ('skill-phoenix@2', 200),
  ('skill-phoenix@3', 400),
  ('skill-phoenix@4', 700),
  ('skill-phoenix@5', 1000),
  ('skill-battlecry', 800),
  ('skill-battlecry@2', 200),
  ('skill-battlecry@3', 400),
  ('skill-battlecry@4', 700),
  ('skill-battlecry@5', 1000),
  ('skill-berserker', 600),
  ('skill-berserker@2', 200),
  ('skill-berserker@3', 400),
  ('skill-berserker@4', 700),
  ('skill-berserker@5', 1000),
  ('skill-stoneskin', 600),
  ('skill-stoneskin@2', 200),
  ('skill-stoneskin@3', 400),
  ('skill-stoneskin@4', 700),
  ('skill-stoneskin@5', 1000),
  ('armor-leather', 400),
  ('armor-steel', 900),
  ('armor-dragon', 1800),
  ('weapon-iron', 400),
  ('weapon-thunder', 900),
  ('weapon-dragon', 1800)
) as v(id, price) where g.id = v.id;
