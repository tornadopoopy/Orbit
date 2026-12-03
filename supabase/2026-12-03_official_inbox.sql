begin;
create table if not exists public.orbit_operator (id uuid primary key references public.profiles(id));
alter table public.orbit_operator enable row level security;
revoke all on public.orbit_operator from public,anon,authenticated;
-- Bind once to the existing account. Verify this UUID in Authentication > Users before running.
insert into public.orbit_operator select id from public.profiles where lower(username)='tornado' and not exists(select 1 from public.orbit_operator) on conflict do nothing;
create or replace function public.orbit_is_operator() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.orbit_operator where id=auth.uid()) $$;
create table if not exists public.orbit_notices(id uuid primary key default gen_random_uuid(), recipient uuid references public.profiles(id), body text not null check(length(body) between 1 and 2000), created_at timestamptz not null default now());
alter table public.orbit_notices enable row level security;
revoke all on public.orbit_notices from public,anon,authenticated;
grant select on public.orbit_notices to authenticated;
drop policy if exists orbit_notice_read on public.orbit_notices;
create policy orbit_notice_read on public.orbit_notices for select to authenticated using(recipient is null or recipient=auth.uid() or public.orbit_is_operator());
create or replace function public.orbit_publish_notice(target text, message text) returns uuid language plpgsql security definer set search_path=public as $$
declare dest uuid; nid uuid;
begin
 if not public.orbit_is_operator() then raise exception 'Not authorized'; end if;
 perform pg_advisory_xact_lock(721008);
 if exists(select 1 from public.orbit_notices where created_at>now()-interval '30 seconds') then raise exception 'Wait 30 seconds between announcements'; end if;
 if target is not null then
 select id into strict dest from public.profiles where lower(username)=lower(trim(target));
 end if;
 insert into public.orbit_notices(recipient,body) values(dest,trim(message)) returning id into nid;
 return nid;
end $$;
revoke all on function public.orbit_is_operator() from public,anon;
revoke all on function public.orbit_publish_notice(text,text) from public,anon;
grant execute on function public.orbit_is_operator() to authenticated;
grant execute on function public.orbit_publish_notice(text,text) to authenticated;
notify pgrst,'reload schema';
commit;