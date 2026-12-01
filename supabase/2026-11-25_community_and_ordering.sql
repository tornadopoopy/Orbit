-- Orbit: Community servers, new channel types, ordering, channel settings, forum posts.
-- Additive. Already applied to the orbit-chat Supabase project; kept here for reference.

-- 1. Servers can turn on "Community"
alter table public.servers add column if not exists community boolean not null default false;

-- 2. Channels: ordering, settings, and a parent for forum posts (threads)
alter table public.channels
  add column if not exists position  integer not null default 0,
  add column if not exists slowmode  integer not null default 0,
  add column if not exists nsfw      boolean not null default false,
  add column if not exists read_only boolean not null default false,
  add column if not exists parent_id uuid references public.channels(id) on delete cascade;

alter table public.channels drop constraint if exists channels_kind_check;
alter table public.channels add  constraint channels_kind_check
  check (kind in ('text','voice','announcement','rules','forum','thread'));
alter table public.channels drop constraint if exists channels_slowmode_check;
alter table public.channels add  constraint channels_slowmode_check check (slowmode between 0 and 21600);
create index if not exists channels_parent_idx on public.channels(parent_id);

-- 3. Server-side enforcement of read-only channels and slowmode.
--    Owners / roles with manage_messages (or admin) are exempt.
create or replace function public.enforce_channel_rules() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record; last_at timestamptz;
begin
  select server_id, kind, read_only, slowmode into c from public.channels where id = new.channel_id;
  if c.server_id is null then return new; end if;                       -- DMs: untouched
  if public.has_perm(c.server_id, 'manage_messages') then return new; end if;
  if c.kind in ('announcement','rules','forum') or c.read_only then
    raise exception 'You do not have permission to send messages in this channel.';
  end if;
  if c.slowmode > 0 then
    select max(created_at) into last_at from public.messages
      where channel_id = new.channel_id and user_id = new.user_id;
    if last_at is not null and now() - last_at < make_interval(secs => c.slowmode) then
      raise exception 'Slowmode is on. Wait a moment before sending another message.';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists messages_enforce_rules on public.messages;
create trigger messages_enforce_rules before insert on public.messages
  for each row execute function public.enforce_channel_rules();

-- 4. Forum posts: a post is a 'thread' channel under the forum channel, with its first message.
create or replace function public.create_forum_post(forum uuid, title text, body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare f record; t uuid; ttl text := left(trim(coalesce(title,'')), 100);
begin
  select server_id, kind into f from public.channels where id = forum;
  if f.server_id is null or f.kind <> 'forum' then raise exception 'Not a forum channel'; end if;
  if not public.is_member(f.server_id) then raise exception 'You are not in this server'; end if;
  if ttl = '' then raise exception 'Give your post a title'; end if;
  if length(trim(coalesce(body,''))) = 0 then raise exception 'Write something in your post'; end if;
  insert into public.channels(server_id, name, kind, parent_id) values (f.server_id, ttl, 'thread', forum) returning id into t;
  insert into public.messages(channel_id, user_id, content) values (t, auth.uid(), left(body, 2000));
  return t;
end $$;

create or replace function public.delete_forum_post(tid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c record; author uuid;
begin
  select server_id, kind into c from public.channels where id = tid;
  if c.kind is distinct from 'thread' then raise exception 'Not a forum post'; end if;
  select user_id into author from public.messages where channel_id = tid order by id limit 1;
  if not (author = auth.uid() or public.has_perm(c.server_id, 'manage_messages')) then
    raise exception 'You can only delete your own posts';
  end if;
  delete from public.channels where id = tid;
end $$;

revoke all on function public.create_forum_post(uuid,text,text) from public, anon;
revoke all on function public.delete_forum_post(uuid) from public, anon;
grant execute on function public.create_forum_post(uuid,text,text) to authenticated;
grant execute on function public.delete_forum_post(uuid) to authenticated;

-- 5. Group DMs: friends OR members of a server you share (who allow DMs), like Discord's New Message window.
create or replace function public.create_group(ids uuid[], gname text) returns uuid
language plpgsql security definer set search_path = public as $$
declare c uuid; u uuid;
begin
  ids := (select coalesce(array_agg(distinct x), '{}') from unnest(ids) x);
  if coalesce(cardinality(ids),0) < 2 or cardinality(ids) > 9 then raise exception 'Pick between 2 and 9 people'; end if;
  foreach u in array ids loop
    if u = auth.uid() then raise exception 'You cannot add yourself'; end if;
    if not (
      exists(select 1 from friendships f where f.status = 'accepted' and ((f.a = auth.uid() and f.b = u) or (f.b = auth.uid() and f.a = u)))
      or (exists(select 1 from members m1 join members m2 on m1.server_id = m2.server_id where m1.user_id = auth.uid() and m2.user_id = u)
          and coalesce((select allow_dms from profiles where id = u), false))
    ) then raise exception 'You can only add friends or server members who allow DMs'; end if;
  end loop;
  insert into channels(dm_users, name) values (array[auth.uid()] || ids, nullif(trim(gname), '')) returning id into c;
  return c;
end $$;
