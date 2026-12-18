-- Ezy's profile: avatar, skills and equipment bought with coins.
-- Run once in Supabase > SQL Editor, after schema.sql. Safe to run again.

create table if not exists public.game_items (
  id text primary key,
  kind text not null check (kind in ('skill', 'armor', 'weapon')),
  name text not null,
  price int not null check (price >= 0)
);

-- Same catalog as src/lib/items.ts.
insert into public.game_items (id, kind, name, price) values
  ('skill-fifty', 'skill', 'Mata Elang', 150),
  ('skill-second', 'skill', 'Kesempatan Kedua', 200),
  ('skill-xp', 'skill', 'Otak Juara', 300),
  ('skill-fit', 'skill', 'Otot Baja', 300),
  ('skill-shield', 'skill', 'Perisai Streak', 250),
  ('armor-basic', 'armor', 'Baju Latihan', 0),
  ('armor-leather', 'armor', 'Zirah Kulit', 200),
  ('armor-steel', 'armor', 'Zirah Baja', 450),
  ('armor-dragon', 'armor', 'Zirah Naga', 900),
  ('weapon-wood', 'weapon', 'Pedang Kayu', 0),
  ('weapon-iron', 'weapon', 'Pedang Besi', 200),
  ('weapon-thunder', 'weapon', 'Tombak Petir', 450),
  ('weapon-dragon', 'weapon', 'Pedang Naga', 900)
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

-- The child never chooses the price: copy it from the catalog.
create or replace function public.set_purchase_price() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select price into new.price from public.game_items where id = new.item_id;
  if new.price is null then
    raise exception 'Item not available';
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
