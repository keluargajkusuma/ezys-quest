-- Ezy's Quest database. Run once in Supabase > SQL Editor.
-- Every table has row level security: family members only see their own family,
-- the child can only add their own activity, and only a parent can approve or change settings.

create extension if not exists pgcrypto;

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  role text not null check (role in ('parent', 'child')),
  display_name text not null
);

create or replace function public.my_family() returns uuid
language sql stable security definer set search_path = public as $$
  select family_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_parent() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'parent')
$$;

create or replace function public.is_child() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'child')
$$;

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  title text not null,
  kind text not null check (kind in ('reps', 'timed', 'distance')),
  target numeric not null check (target > 0),
  xp int not null check (xp between 0 and 500),
  coins int not null check (coins between 0 and 500),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.challenge_submissions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  child_id uuid not null references public.profiles (id) on delete cascade,
  value numeric not null check (value >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  child_id uuid not null references public.profiles (id) on delete cascade,
  subject text not null,
  topic text not null,
  correct int not null,
  total int not null,
  xp int not null,
  coins int not null,
  created_at timestamptz not null default now(),
  -- Same rules as src/lib/rules.ts: 10 XP per correct answer, +20 at 80% or more, 1 coin per correct answer.
  check (total between 1 and 50 and correct between 0 and total),
  check (xp = correct * 10 + case when correct * 5 >= total * 4 then 20 else 0 end),
  check (coins = correct)
);

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  category text not null,
  name text not null,
  price int not null check (price > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.redemptions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  reward_id uuid not null references public.rewards (id) on delete cascade,
  child_id uuid not null references public.profiles (id) on delete cascade,
  price int not null default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- The child never chooses the price: copy it from the reward.
create or replace function public.set_redemption_price() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select price into new.price from public.rewards
   where id = new.reward_id and family_id = new.family_id and active;
  if new.price is null then
    raise exception 'Reward not available';
  end if;
  return new;
end $$;

create trigger redemption_price before insert on public.redemptions
for each row execute function public.set_redemption_price();

alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_submissions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.rewards enable row level security;
alter table public.redemptions enable row level security;

create policy "family read" on public.families for select using (id = public.my_family());
create policy "family read" on public.profiles for select using (family_id = public.my_family());

create policy "family read" on public.challenges for select using (family_id = public.my_family());
create policy "parent write" on public.challenges for all
  using (family_id = public.my_family() and public.is_parent())
  with check (family_id = public.my_family() and public.is_parent());

create policy "family read" on public.rewards for select using (family_id = public.my_family());
create policy "parent write" on public.rewards for all
  using (family_id = public.my_family() and public.is_parent())
  with check (family_id = public.my_family() and public.is_parent());

create policy "family read" on public.quiz_attempts for select using (family_id = public.my_family());
create policy "child adds own" on public.quiz_attempts for insert
  with check (family_id = public.my_family() and child_id = auth.uid() and public.is_child());

create policy "family read" on public.challenge_submissions for select using (family_id = public.my_family());
create policy "child adds own" on public.challenge_submissions for insert
  with check (family_id = public.my_family() and child_id = auth.uid() and public.is_child() and status = 'pending'
    and exists (select 1 from public.challenges c where c.id = challenge_id and c.family_id = public.my_family() and c.active));
create policy "parent reviews" on public.challenge_submissions for update
  using (family_id = public.my_family() and public.is_parent())
  with check (family_id = public.my_family() and public.is_parent());

create policy "family read" on public.redemptions for select using (family_id = public.my_family());
create policy "child adds own" on public.redemptions for insert
  with check (family_id = public.my_family() and child_id = auth.uid() and public.is_child() and status = 'pending');
create policy "parent reviews" on public.redemptions for update
  using (family_id = public.my_family() and public.is_parent())
  with check (family_id = public.my_family() and public.is_parent());

grant select, insert, update, delete on all tables in schema public to authenticated;
