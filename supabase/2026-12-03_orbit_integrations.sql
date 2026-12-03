begin;
create table if not exists public.orbit_bots (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 40), description text not null default '' check(char_length(description)<=300),
 command text not null check(command ~ '^[a-z][a-z0-9_-]{0,24}$'), response text not null check(char_length(response) between 1 and 1000)
);
alter table public.orbit_bots enable row level security;
revoke all on public.orbit_bots from public,anon,authenticated;
grant select,insert,update,delete on public.orbit_bots to authenticated;
drop policy if exists orbit_bot_owner on public.orbit_bots;
create policy orbit_bot_owner on public.orbit_bots for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table if not exists public.orbit_bot_installs (
 bot_id uuid references public.orbit_bots(id) on delete cascade, server_id uuid references public.servers(id) on delete cascade, primary key(bot_id,server_id)
);
alter table public.orbit_bot_installs enable row level security;
revoke all on public.orbit_bot_installs from public,anon,authenticated;
grant select,insert,delete on public.orbit_bot_installs to authenticated;
drop policy if exists orbit_install_read on public.orbit_bot_installs;
create policy orbit_install_read on public.orbit_bot_installs for select to authenticated using(public.has_perm(server_id,'manage_server'));
drop policy if exists orbit_install_add on public.orbit_bot_installs;
create policy orbit_install_add on public.orbit_bot_installs for insert to authenticated with check(public.has_perm(server_id,'manage_server') and exists(select 1 from public.orbit_bots b where b.id=bot_id and b.owner_id=auth.uid()));
drop policy if exists orbit_install_remove on public.orbit_bot_installs;
create policy orbit_install_remove on public.orbit_bot_installs for delete to authenticated using(public.has_perm(server_id,'manage_server'));
create or replace function public.orbit_bot_commands(sid uuid) returns table(name text,command text,response text) language sql stable security definer set search_path=public as $$ select b.name,b.command,b.response from public.orbit_bots b join public.orbit_bot_installs i on i.bot_id=b.id where i.server_id=sid and auth.uid() is not null and public.is_member(sid) $$;
revoke all on function public.orbit_bot_commands(uuid) from public,anon;
grant execute on function public.orbit_bot_commands(uuid) to authenticated;
create table if not exists public.orbit_webhooks (
 id uuid primary key default gen_random_uuid(), server_id uuid not null references public.servers(id) on delete cascade,
 channel_id uuid not null references public.channels(id) on delete cascade, owner_id uuid not null references public.profiles(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 40), secret_hash bytea not null, last_sent timestamptz
);
alter table public.orbit_webhooks enable row level security;
revoke all on public.orbit_webhooks from public,anon,authenticated;
grant select(id,server_id,channel_id,name,last_sent),delete on public.orbit_webhooks to authenticated;
drop policy if exists orbit_hook_manage on public.orbit_webhooks;
create policy orbit_hook_manage on public.orbit_webhooks for all to authenticated using(public.has_perm(server_id,'manage_server'));
create or replace function public.orbit_hook_create(cid uuid, label text, secret text) returns uuid language plpgsql security definer set search_path=public as $$
declare sid uuid; hid uuid;
begin
 select c.server_id into sid from public.channels c where c.id=cid and c.kind='text' and not coalesce(c.read_only,false);
 if auth.uid() is null or sid is null or not coalesce(public.has_perm(sid,'manage_server'),false) or length(secret)<>64 then raise exception 'Not permitted'; end if;
 insert into public.orbit_webhooks(server_id,channel_id,owner_id,name,secret_hash) values(sid,cid,auth.uid(),label,sha256(convert_to(secret,'UTF8'))) returning id into hid;
 return hid;
end $$;
revoke all on function public.orbit_hook_create(uuid,text,text) from public,anon;
grant execute on function public.orbit_hook_create(uuid,text,text) to authenticated;
-- Delivery intentionally disabled until existing message policies and moderation rules are verified.
notify pgrst,'reload schema';
commit;