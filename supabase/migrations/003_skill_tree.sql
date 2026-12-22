-- Ezy's Quest: skill tree. Some skills can only be unlocked after other skills reach a paid level.
-- Run once in the Supabase SQL Editor after 002_profile.sql. Safe to run again.

-- A skill can need several skills at once, from different branches.
alter table public.game_items drop column if exists requires;
alter table public.game_items add column requires text[];

update public.game_items set requires = array['skill-eagle@2', 'skill-iron@2'] where id = 'skill-second';
update public.game_items set requires = array['skill-second@2', 'skill-guard@2'] where id = 'skill-brain';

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
