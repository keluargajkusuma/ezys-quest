-- Ezy's Quest: skill tree. Some skills can only be unlocked after another skill reaches a paid level.
-- Run once in the Supabase SQL Editor after 002_profile.sql. Safe to run again.

alter table public.game_items add column if not exists requires text references public.game_items (id);

update public.game_items set requires = null where kind = 'skill';
update public.game_items set requires = 'skill-eagle@2' where id = 'skill-second';
update public.game_items set requires = 'skill-second@2' where id = 'skill-brain';

-- Same rules as 002, plus the skill tree check.
create or replace function public.set_purchase_price() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  need text;
begin
  select price, requires into new.price, need from public.game_items where id = new.item_id;
  if new.price is null then
    raise exception 'Item not available';
  end if;
  -- Skill tree: the skill before this one in its branch must reach the required level first.
  if need is not null and not exists (
    select 1 from public.purchases p where p.child_id = new.child_id and p.item_id = need
  ) then
    raise exception 'Level up the skill before this one in the tree first';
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
