begin;
-- Repair stage RPC and explicitly qualify all column references.
create or replace function public.stage_action(room uuid,target uuid,action text) returns void language plpgsql security definer set search_path=public as $$
declare v_server uuid; v_actor uuid:=auth.uid(); v_mod boolean;
begin
 select c.server_id into v_server from public.channels c where c.id=room and c.kind='stage';
 if v_actor is null or v_server is null or not (exists(select 1 from public.members m where m.server_id=v_server and m.user_id=v_actor) or exists(select 1 from public.servers s where s.id=v_server and s.owner_id=v_actor)) then raise exception 'You must belong to this server'; end if;
 v_mod:=coalesce(public.has_perm(v_server,'manage_channels'),false) or exists(select 1 from public.servers s where s.id=v_server and s.owner_id=v_actor);
 if action='join' and target=v_actor then
 insert into public.stage_members(channel_id,user_id,speaker,requested) values(room,v_actor,v_mod,false) on conflict(channel_id,user_id) do update set speaker=excluded.speaker,requested=false;
 elsif action='leave' and target=v_actor then delete from public.stage_members m where m.channel_id=room and m.user_id=v_actor;
 elsif action in ('request','cancel','audience') and target=v_actor then update public.stage_members m set requested=(action='request'),speaker=case when action='audience' then false else m.speaker end where m.channel_id=room and m.user_id=v_actor;
 elsif action in ('promote','demote') and v_mod then update public.stage_members m set speaker=(action='promote'),requested=false where m.channel_id=room and m.user_id=target;
 else raise exception 'Not permitted'; end if;
end $$;
revoke all on function public.stage_action(uuid,uuid,text) from public,anon;
grant execute on function public.stage_action(uuid,uuid,text) to authenticated;
create table if not exists public.verified_servers(server_id uuid primary key references public.servers(id) on delete cascade,verified_at timestamptz not null default now());
alter table public.verified_servers enable row level security;
revoke all on public.verified_servers from public,anon,authenticated;
grant select on public.verified_servers to authenticated;
drop policy if exists verified_servers_read on public.verified_servers;
create policy verified_servers_read on public.verified_servers for select to authenticated using(true);
create or replace function public.verified_server_owners(ids uuid[]) returns table(user_id uuid) language sql stable security definer set search_path=public as $$ select distinct s.owner_id from public.servers s join public.verified_servers v on v.server_id=s.id where s.owner_id=any(ids) and auth.uid() is not null $$;
revoke all on function public.verified_server_owners(uuid[]) from public,anon;
grant execute on function public.verified_server_owners(uuid[]) to authenticated;
alter table public.profile_badges drop constraint if exists profile_badges_badge_check;
alter table public.profile_badges add constraint profile_badges_badge_check check(badge in ('verified','staff','bug_hunter','contributor','event_host','founder','developer','community_helper','artist','translator'));
-- Verify a server as database administrator:
-- insert into public.verified_servers(server_id) values ('YOUR-SERVER-UUID') on conflict do nothing;
notify pgrst, 'reload schema';
commit;