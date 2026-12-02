begin;
alter table public.channels drop constraint if exists channels_kind_check;
alter table public.channels add constraint channels_kind_check check(kind in ('text','voice','announcement','rules','forum','thread','media','stage'));
create table if not exists public.stage_members (
 channel_id uuid references public.channels(id) on delete cascade,
 user_id uuid references public.profiles(id) on delete cascade,
 speaker boolean not null default false,
 requested boolean not null default false,
 primary key(channel_id,user_id)
);
alter table public.stage_members enable row level security;
revoke all on public.stage_members from public,anon,authenticated;
grant select on public.stage_members to authenticated;
drop policy if exists stage_read on public.stage_members;
create policy stage_read on public.stage_members for select to authenticated using (exists(select 1 from public.channels c where c.id=channel_id and c.kind='stage' and public.is_member(c.server_id)));
create or replace function public.stage_action(room uuid, target uuid, action text) returns void language plpgsql security definer set search_path=public as $$
declare sid uuid; actor uuid:=auth.uid();
begin
 select server_id into sid from public.channels where id=room and kind='stage';
 if actor is null or sid is null or not public.is_member(sid) then raise exception 'Not a stage member'; end if;
 if action='join' and target=actor then
 insert into stage_members(channel_id,user_id,speaker) values(room,actor,public.has_perm(sid,'manage_channels')) on conflict(channel_id,user_id) do update set speaker=excluded.speaker,requested=false;
 elsif action='leave' and target=actor then delete from stage_members where channel_id=room and user_id=actor;
 elsif action in ('request','cancel','audience') and target=actor then
 update stage_members set requested=(action='request'),speaker=case when action='audience' then false else speaker end where channel_id=room and user_id=actor;
 elsif action in ('promote','demote') and public.has_perm(sid,'manage_channels') then
 update stage_members set speaker=(action='promote'),requested=false where channel_id=room and user_id=target;
 else raise exception 'Not permitted'; end if;
end $$;
revoke all on function public.stage_action(uuid,uuid,text) from public,anon;
grant execute on function public.stage_action(uuid,uuid,text) to authenticated;
commit;
