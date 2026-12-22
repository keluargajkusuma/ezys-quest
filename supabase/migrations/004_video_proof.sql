-- Ezy's Quest: optional proof videos for fitness challenges.
-- Run once in the Supabase SQL Editor after 003_skill_tree.sql. Safe to run again.

alter table public.challenges add column if not exists video_required boolean not null default false;
alter table public.challenge_submissions add column if not exists video_path text;

-- Ezy can only send a challenge that needs a video with one attached, and only from Ezy's own folder.
drop policy if exists "child adds own" on public.challenge_submissions;
create policy "child adds own" on public.challenge_submissions for insert
  with check (
    family_id = public.my_family() and child_id = auth.uid() and public.is_child() and status = 'pending'
    and exists (
      select 1 from public.challenges c
      where c.id = challenge_id and c.family_id = public.my_family() and c.active
        and (not c.video_required or video_path is not null)
    )
    and (video_path is null or video_path like public.my_family()::text || '/' || auth.uid()::text || '/%')
  );

-- A private bucket: videos up to 50 MB, played back through short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proofs', 'proofs', false, 52428800, array['video/*'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Files sit at <family id>/<child id>/<file>.
drop policy if exists "proofs child uploads" on storage.objects;
create policy "proofs child uploads" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'proofs' and public.is_child()
    and (storage.foldername(name))[1] = public.my_family()::text
    and (storage.foldername(name))[2] = auth.uid()::text
  );
drop policy if exists "proofs family reads" on storage.objects;
create policy "proofs family reads" on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and (storage.foldername(name))[1] = public.my_family()::text);
drop policy if exists "proofs parent deletes" on storage.objects;
create policy "proofs parent deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'proofs' and public.is_parent() and (storage.foldername(name))[1] = public.my_family()::text);
-- Ezy cannot delete a video once it is uploaded, so proof stays until a parent's cleanup.
drop policy if exists "proofs child removes own" on storage.objects;
