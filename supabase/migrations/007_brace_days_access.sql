-- Ezy's Quest: 005 created brace_days without giving signed-in users access to it, so the app stopped with
-- "permission denied for table brace_days". The row level security rules from 005 still decide who may do what.
-- Run once in the Supabase SQL Editor. Safe to run again.

grant select, insert, delete on public.brace_days to authenticated;
