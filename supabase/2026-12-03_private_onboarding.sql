begin;
alter table public.channels add column if not exists orbit_private boolean not null default false;
alter table public.channels add column if not exists orbit_allowed_roles uuid[] not null default '{}';
alter table public.channels add column if not exists orbit_allowed_users uuid[] not null default '{}';
-- Restrict to ordinary text channels until voice, threads and attachment access are audited.
alter table public.channels add constraint orbit_private_text_only check(not orbit_private or kind='text');
create or replace function public.orbit_channel_access(cid uuid) returns boolean language sql stable security definer set search_path=public as $$
 select coalesce((select case when not c.orbit_private then true else auth.uid() is not null and (public.has_perm(c.server_id,'manage_channels') or exists(select 1 from public.servers s where s.id=c.server_id and s.owner_id=auth.uid()) or (public.is_member(c.server_id) and (auth.uid()=any(c.orbit_allowed_users) or exists(select 1 from public.member_roles mr where mr.server_id=c.server_id and mr.user_id=auth.uid() and mr.role_id=any(c.orbit_allowed_roles))))) end from public.channels c where c.id=cid),false)
$$;
revoke all on function public.orbit_channel_access(uuid) from public;
grant execute on function public.orbit_channel_access(uuid) to authenticated,anon;
create policy orbit_channel_restrict on public.channels as restrictive for select to public using(public.orbit_channel_access(id));
create policy orbit_message_restrict on public.messages as restrictive for all to public using(public.orbit_channel_access(channel_id)) with check(public.orbit_channel_access(channel_id));
create table public.orbit_onboarding(server_id uuid primary key references public.servers(id) on delete cascade, question text not null check(length(question)<=200), role_ids uuid[] not null default '{}');
alter table public.orbit_onboarding enable row level security;
grant select,insert,update,delete on public.orbit_onboarding to authenticated;
create policy orbit_onboard_read on public.orbit_onboarding for select to authenticated using(public.is_member(server_id));
create policy orbit_onboard_manage on public.orbit_onboarding for all to authenticated using(public.has_perm(server_id,'manage_roles')) with check(public.has_perm(server_id,'manage_roles'));
create or replace function public.orbit_onboard_choose(sid uuid, chosen uuid[]) returns void language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is null or not coalesce(public.is_member(sid),false) then raise exception 'Not a member'; end if;
 insert into public.member_roles(server_id,user_id,role_id)
 select sid,auth.uid(),r.id from public.roles r join public.orbit_onboarding o on o.server_id=r.server_id where r.server_id=sid and r.id=any(o.role_ids) and r.id=any(chosen) and to_jsonb(r.perms)='[]'::jsonb
 on conflict do nothing;
end $$;
revoke all on function public.orbit_onboard_choose(uuid,uuid[]) from public,anon;
grant execute on function public.orbit_onboard_choose(uuid,uuid[]) to authenticated;
notify pgrst,'reload schema';
commit;