-- Run after schema.sql, once you have created two users in Supabase > Authentication > Users
-- (one for the parent, one for Ezy). Replace the two emails below, then run it in the SQL Editor.

do $$
declare
  fam uuid;
  parent_email text := 'PARENT_EMAIL_HERE';
  child_email  text := 'CHILD_EMAIL_HERE';
begin
  insert into public.families (name) values ('Keluarga Ezy') returning id into fam;

  insert into public.profiles (id, family_id, role, display_name)
  select id, fam, 'parent', 'Ayah/Bunda' from auth.users where email = parent_email;
  insert into public.profiles (id, family_id, role, display_name)
  select id, fam, 'child', 'Ezy' from auth.users where email = child_email;

  if (select count(*) from public.profiles where family_id = fam) <> 2 then
    raise exception 'Could not find both users. Check the two emails.';
  end if;

  insert into public.challenges (family_id, title, kind, target, xp, coins) values
    (fam, 'Push-up Warrior', 'reps', 20, 40, 15),
    (fam, 'Sit-up Squad', 'reps', 25, 40, 15),
    (fam, 'Plank Titan', 'timed', 60, 30, 10),
    (fam, 'Lompat tali', 'reps', 100, 40, 15),
    (fam, 'Lari 1 km', 'distance', 1, 60, 20);

  insert into public.rewards (family_id, category, name, price) values
    (fam, 'Waktu main', 'Main game 30 menit', 150),
    (fam, 'Uang jajan', 'Jajan Rp20.000', 200),
    (fam, 'Pengalaman', 'Pilih menu makan malam', 120),
    (fam, 'Hak istimewa', 'Tidur 30 menit lebih larut', 180),
    (fam, 'Avatar', 'Kostum Ksatria Naga', 300),
    (fam, 'Wishlist', 'Set Lego pilihan Ezy', 1500);
end $$;
