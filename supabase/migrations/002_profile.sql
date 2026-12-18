-- Ezy's profile: avatar, skills and equipment bought with coins.
-- Run once in Supabase > SQL Editor, after schema.sql. Safe to run again.

create table if not exists public.game_items (
  id text primary key,
  kind text not null check (kind in ('skill', 'armor', 'weapon')),
  name text not null,
  price int not null check (price >= 0)
);

-- Same catalog as src/lib/items.ts. Skills: unlock, then one row per paid level.

insert into public.game_items (id, kind, name, price) values
  ('skill-eagle', 'skill', 'Eagle Eye', 100),
  ('skill-eagle@2', 'skill', 'Eagle Eye Lv 2', 100),
  ('skill-eagle@3', 'skill', 'Eagle Eye Lv 3', 200),
  ('skill-eagle@4', 'skill', 'Eagle Eye Lv 4', 350),
  ('skill-eagle@5', 'skill', 'Eagle Eye Lv 5', 500),
  ('skill-second', 'skill', 'Second Chance', 120),
  ('skill-second@2', 'skill', 'Second Chance Lv 2', 100),
  ('skill-second@3', 'skill', 'Second Chance Lv 3', 200),
  ('skill-second@4', 'skill', 'Second Chance Lv 4', 350),
  ('skill-second@5', 'skill', 'Second Chance Lv 5', 500),
  ('skill-brain', 'skill', 'Brainpower', 150),
  ('skill-brain@2', 'skill', 'Brainpower Lv 2', 100),
  ('skill-brain@3', 'skill', 'Brainpower Lv 3', 200),
  ('skill-brain@4', 'skill', 'Brainpower Lv 4', 350),
  ('skill-brain@5', 'skill', 'Brainpower Lv 5', 500),
  ('skill-iron', 'skill', 'Iron Muscle', 150),
  ('skill-iron@2', 'skill', 'Iron Muscle Lv 2', 100),
  ('skill-iron@3', 'skill', 'Iron Muscle Lv 3', 200),
  ('skill-iron@4', 'skill', 'Iron Muscle Lv 4', 350),
  ('skill-iron@5', 'skill', 'Iron Muscle Lv 5', 500),
  ('skill-guard', 'skill', 'Streak Guard', 120),
  ('skill-guard@2', 'skill', 'Streak Guard Lv 2', 100),
  ('skill-guard@3', 'skill', 'Streak Guard Lv 3', 200),
  ('skill-guard@4', 'skill', 'Streak Guard Lv 4', 350),
  ('skill-guard@5', 'skill', 'Streak Guard Lv 5', 500),
  ('armor-basic', 'armor', 'Training Tunic', 0),
  ('armor-leather', 'armor', 'Leather Armor', 200),
  ('armor-steel', 'armor', 'Steel Plate', 450),
  ('armor-dragon', 'armor', 'Dragon Scale', 900),
  ('weapon-wood', 'weapon', 'Wooden Sword', 0),
  ('weapon-iron', 'weapon', 'Iron Sword', 200),
  ('weapon-thunder', 'weapon', 'Thunder Spear', 450),
  ('weapon-dragon', 'weapon', 'Dragon Blade', 900)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price;

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  child_id uuid not null references public.profiles (id) on delete cascade,
  item_id text not null references public.game_items (id),
  price int not null default 0,
  created_at timestamptz not null default now(),
  unique (child_id, item_id)
);

-- Old rows from an earlier draft are removed when nobody bought them.
delete from public.game_items g where g.id in ('skill-fifty','skill-xp','skill-fit','skill-shield')
  and not exists (select 1 from public.purchases p where p.item_id = g.id);

-- The child never chooses the price: copy it from the catalog.
create or replace function public.set_purchase_price() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select price into new.price from public.game_items where id = new.item_id;
  if new.price is null then
    raise exception 'Item not available';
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

drop trigger if exists purchase_price on public.purchases;
create trigger purchase_price before insert on public.purchases
for each row execute function public.set_purchase_price();

create table if not exists public.characters (
  child_id uuid primary key references public.profiles (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.game_items enable row level security;
alter table public.purchases enable row level security;
alter table public.characters enable row level security;

drop policy if exists "anyone signed in reads" on public.game_items;
create policy "anyone signed in reads" on public.game_items for select to authenticated using (true);

drop policy if exists "family read" on public.purchases;
create policy "family read" on public.purchases for select using (family_id = public.my_family());
drop policy if exists "child buys" on public.purchases;
create policy "child buys" on public.purchases for insert
  with check (family_id = public.my_family() and child_id = auth.uid() and public.is_child());
drop policy if exists "parent refunds" on public.purchases;
create policy "parent refunds" on public.purchases for delete
  using (family_id = public.my_family() and public.is_parent());

drop policy if exists "family read" on public.characters;
create policy "family read" on public.characters for select using (family_id = public.my_family());
drop policy if exists "child edits own" on public.characters;
create policy "child edits own" on public.characters for all
  using (child_id = auth.uid() and family_id = public.my_family())
  with check (child_id = auth.uid() and family_id = public.my_family() and public.is_child());

grant select on public.game_items to authenticated;
grant select, insert, update, delete on public.purchases, public.characters to authenticated;
