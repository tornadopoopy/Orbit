-- Orbit: block users, server bans, member timeouts. Already applied to the live project.
create table if not exists public.blocks(
  blocker uuid not null, blocked uuid not null, created_at timestamptz not null default now(),
  primary key (blocker, blocked));
alter table public.blocks enable row level security;
drop policy if exists blocks_sel on public.blocks; create policy blocks_sel on public.blocks for select using (blocker = auth.uid());
drop policy if exists blocks_del on public.blocks; create policy blocks_del on public.blocks for delete using (blocker = auth.uid());

create or replace function public.block_user(u uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if u = auth.uid() then raise exception 'You cannot block yourself'; end if;
  insert into blocks(blocker, blocked) values (auth.uid(), u) on conflict do nothing;
  delete from friendships where (a = auth.uid() and b = u) or (a = u and b = auth.uid());
end $$;

create or replace function public.open_dm(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare c uuid; begin
 if other = auth.uid() then raise exception 'You cannot DM yourself'; end if;
 if exists(select 1 from blocks where (blocker = auth.uid() and blocked = other) or (blocker = other and blocked = auth.uid())) then raise exception 'You cannot message this user'; end if;
 select id into c from channels where server_id is null and cardinality(dm_users)=2 and dm_users @> array[auth.uid(),other] limit 1;
 if c is null then
  if not (select allow_dms from profiles where id=other) then raise exception 'This user has DMs turned off'; end if;
  insert into channels(dm_users) values(array[auth.uid(),other]) returning id into c;
 end if; return c; end $$;

create or replace function public.add_friend(uname text) returns text
language plpgsql security definer set search_path = public as $$
declare t uuid; begin
 select id into t from profiles where lower(username)=lower(trim(uname));
 if t is null then raise exception 'No user with that username'; end if;
 if t = auth.uid() then raise exception 'You cannot add yourself'; end if;
 if exists(select 1 from blocks where (blocker = auth.uid() and blocked = t) or (blocker = t and blocked = auth.uid())) then raise exception 'Unable to send a friend request to this user'; end if;
 if exists(select 1 from friendships where a=t and b=auth.uid()) then update friendships set status='accepted' where a=t and b=auth.uid(); return 'You are now friends!'; end if;
 if not (select allow_fr from profiles where id=t) then raise exception 'This user is not accepting friend requests'; end if;
 insert into friendships(a,b) values(auth.uid(),t) on conflict do nothing; return 'Friend request sent!'; end $$;

create or replace function public.dm_block_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare du uuid[]; begin
 select dm_users into du from channels where id = new.channel_id;
 if du is null or cardinality(du) <> 2 then return new; end if;
 if exists(select 1 from blocks b where (b.blocker = new.user_id and b.blocked = any(du)) or (b.blocked = new.user_id and b.blocker = any(du))) then
   raise exception 'You cannot message this user.'; end if;
 return new; end $$;
drop trigger if exists messages_dm_block on public.messages;
create trigger messages_dm_block before insert on public.messages for each row execute function public.dm_block_check();

create table if not exists public.server_bans(
  server_id uuid not null references public.servers(id) on delete cascade, user_id uuid not null,
  banned_by uuid, created_at timestamptz not null default now(), primary key (server_id, user_id));
alter table public.server_bans enable row level security;
drop policy if exists bans_sel on public.server_bans;
create policy bans_sel on public.server_bans for select using (public.has_perm(server_id, 'ban'));

create or replace function public.ban_member(sid uuid, u uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
 if not public.has_perm(sid, 'ban') then raise exception 'You need the Ban Members permission'; end if;
 if u = auth.uid() then raise exception 'You cannot ban yourself'; end if;
 if exists(select 1 from servers where id = sid and owner_id = u) then raise exception 'You cannot ban the server owner'; end if;
 delete from member_roles where server_id = sid and user_id = u;
 delete from members where server_id = sid and user_id = u;
 insert into server_bans(server_id, user_id, banned_by) values (sid, u, auth.uid()) on conflict do nothing;
end $$;
create or replace function public.unban_member(sid uuid, u uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
 if not public.has_perm(sid, 'ban') then raise exception 'You need the Ban Members permission'; end if;
 delete from server_bans where server_id = sid and user_id = u;
end $$;
create or replace function public.ban_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
 if exists(select 1 from server_bans where server_id = new.server_id and user_id = new.user_id) then raise exception 'You are banned from this server.'; end if;
 return new; end $$;
drop trigger if exists members_ban_guard on public.members;
create trigger members_ban_guard before insert on public.members for each row execute function public.ban_guard();

alter table public.members add column if not exists timeout_until timestamptz;
create or replace function public.timeout_member(sid uuid, u uuid, mins int) returns void
language plpgsql security definer set search_path = public as $$
begin
 if not public.has_perm(sid, 'kick') then raise exception 'You need the Kick Members permission'; end if;
 if u = auth.uid() then raise exception 'You cannot time yourself out'; end if;
 if exists(select 1 from servers where id = sid and owner_id = u) then raise exception 'You cannot time out the server owner'; end if;
 update members set timeout_until = case when coalesce(mins,0) > 0 then now() + make_interval(mins => least(mins, 40320)) end where server_id = sid and user_id = u;
end $$;
create or replace function public.timeout_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare sid uuid; t timestamptz; begin
 select server_id into sid from channels where id = new.channel_id;
 if sid is null then return new; end if;
 select timeout_until into t from members where server_id = sid and user_id = new.user_id;
 if t is not null and t > now() then raise exception 'You are timed out in this server.'; end if;
 return new; end $$;
drop trigger if exists messages_timeout on public.messages;
create trigger messages_timeout before insert on public.messages for each row execute function public.timeout_check();

revoke all on function public.block_user(uuid), public.ban_member(uuid,uuid), public.unban_member(uuid,uuid), public.timeout_member(uuid,uuid,int) from public, anon;
grant execute on function public.block_user(uuid), public.ban_member(uuid,uuid), public.unban_member(uuid,uuid), public.timeout_member(uuid,uuid,int) to authenticated;
