-- Orbit Chat: role display settings, baseline permissions and text-channel threads.
-- Run this in the Supabase SQL editor before using the new controls.
begin;

alter table public.roles
 add column if not exists position integer not null default 0,
 add column if not exists role_style text not null default 'solid',
 add column if not exists role_color2 text,
 add column if not exists role_icon text,
 add column if not exists hoist boolean not null default false,
 add column if not exists mentionable boolean not null default false;

alter table public.servers add column if not exists orbit_everyone_permissions text[] not null
 default array['view_channels','send_messages','send_messages_in_threads',
 'create_public_threads','read_message_history','attach_files','embed_links',
 'add_reactions','use_external_emojis','use_application_commands',
 'connect','speak','stream','change_nickname','create_invites'];

alter table public.channels
 add column if not exists orbit_archived boolean not null default false;

-- Permission keys in a role are additive to @everyone. Owner always has full access.
create or replace function public.orbit_has_permission(sid uuid, p text)
returns boolean language sql stable security definer set search_path=public as $$
 select coalesce((
  select s.owner_id=auth.uid()
   or (public.is_member(sid) and (
    p=any(s.orbit_everyone_permissions)
    or exists (
     select 1 from public.member_roles mr join public.roles r on r.id=mr.role_id
     where mr.server_id=sid and mr.user_id=auth.uid()
      and (to_jsonb(r.perms) ? 'admin' or to_jsonb(r.perms) ? p)
    )
   ))
  from public.servers s where s.id=sid
 ),false)
$$;
revoke all on function public.orbit_has_permission(uuid,text) from public,anon;
grant execute on function public.orbit_has_permission(uuid,text) to authenticated;

-- Existing private-channel checks apply to threads through their parent channel.
create or replace function public.orbit_thread_access(cid uuid)
returns boolean language plpgsql stable security definer set search_path=public as $$
declare ch record;
begin
 select server_id,kind,parent_id into ch from public.channels where id=cid;
 if not found then return false; end if;
 if ch.server_id is null then return true; end if;
 if not public.is_member(ch.server_id) then return false; end if;
 if not public.orbit_has_permission(ch.server_id,'view_channels') then return false; end if;
 if ch.kind='thread' and ch.parent_id is not null then
   return public.orbit_channel_access(ch.parent_id);
 end if;
 return true;
end $$;
revoke all on function public.orbit_thread_access(uuid) from public,anon;
grant execute on function public.orbit_thread_access(uuid) to authenticated;

drop policy if exists orbit_thread_visibility on public.channels;
create policy orbit_thread_visibility on public.channels as restrictive for select to public
 using (server_id is null or public.orbit_thread_access(id));

drop policy if exists orbit_thread_message_visibility on public.messages;
create policy orbit_thread_message_visibility on public.messages as restrictive for all to public
 using(public.orbit_thread_access(channel_id))
 with check(public.orbit_thread_access(channel_id));

-- Apply supported role toggles to real message writes, not only UI.
create or replace function public.enforce_channel_rules() returns trigger
language plpgsql security definer set search_path=public as $$
declare c record; last_at timestamptz; editor boolean;
begin
 select server_id,kind,read_only,slowmode,orbit_archived into c
 from public.channels where id=new.channel_id;
 if c.server_id is null then return new; end if; -- existing DM behavior
 if not public.is_member(c.server_id) then raise exception 'Not a member of this server'; end if;
 editor := public.has_perm(c.server_id,'manage_messages');
 if c.kind='thread' then
   if c.orbit_archived then raise exception 'This thread is archived'; end if;
   if not (editor or public.orbit_has_permission(c.server_id,'send_messages_in_threads')) then
     raise exception 'You cannot reply in threads';
   end if;
 elsif not (editor or public.orbit_has_permission(c.server_id,'send_messages')) then
   raise exception 'You cannot send messages in this channel';
 end if;
 if not editor then
   if c.kind in ('announcement','rules','forum') or c.read_only then
     raise exception 'You do not have permission to send messages in this channel';
   end if;
   if c.slowmode > 0 then
     select max(created_at) into last_at from public.messages
       where channel_id=new.channel_id and user_id=new.user_id;
     if last_at is not null and now()-last_at < make_interval(secs=>c.slowmode) then
       raise exception 'Slowmode is on. Wait a moment before sending another message';
     end if;
   end if;
 end if;
 if new.attachment is not null and not (editor or public.orbit_has_permission(c.server_id,'attach_files')) then
   raise exception 'You cannot attach files';
 end if;
 if coalesce(new.content,'') ~* '@(everyone|here)\M'
    and not (editor or public.orbit_has_permission(c.server_id,'mention_everyone')) then
   raise exception 'You cannot mention everyone or here';
 end if;
 return new;
end $$;
-- The existing messages_enforce_rules trigger calls the replaced function.

create or replace function public.create_orbit_thread(parent uuid, title text, body text)
returns uuid language plpgsql security definer set search_path=public as $$
declare c record; t uuid; nm text:=left(trim(coalesce(title,'')),100);
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 select server_id,kind,orbit_private,read_only into c from public.channels where id=parent;
 if not found or c.kind <> 'text' then raise exception 'Choose a text channel'; end if;
 if c.orbit_private then raise exception 'Threads are not supported in private channels yet'; end if;
 if c.read_only and not public.has_perm(c.server_id,'manage_messages') then
   raise exception 'This channel is read only';
 end if;
 if not public.is_member(c.server_id) or not (public.orbit_has_permission(c.server_id,'create_public_threads') or public.has_perm(c.server_id,'manage_messages')) then
   raise exception 'You cannot create threads here';
 end if;
 if nm='' or length(trim(coalesce(body,'')))=0 then raise exception 'Add a thread title and message'; end if;
 insert into public.channels(server_id,name,kind,parent_id)
 values(c.server_id,nm,'thread',parent) returning id into t;
 insert into public.messages(channel_id,user_id,content)
 values(t,auth.uid(),left(trim(body),2000));
 return t;
end $$;

create or replace function public.orbit_archive_thread(tid uuid, should_archive boolean)
returns void language plpgsql security definer set search_path=public as $$
declare c record; first_author uuid;
begin
 select server_id,kind,parent_id into c from public.channels where id=tid;
 if not found or c.kind<>'thread' then raise exception 'Not a thread'; end if;
 select user_id into first_author from public.messages where channel_id=tid order by created_at,id limit 1;
 if not (first_author=auth.uid() or public.has_perm(c.server_id,'manage_messages')
         or public.orbit_has_permission(c.server_id,'manage_threads')) then
  raise exception 'You cannot manage this thread';
 end if;
 update public.channels set orbit_archived=should_archive where id=tid;
end $$;

create or replace function public.orbit_delete_text_thread(tid uuid)
returns void language plpgsql security definer set search_path=public as $$
declare c record; parent_kind text; first_author uuid;
begin
 select server_id,kind,parent_id into c from public.channels where id=tid;
 if not found or c.kind<>'thread' then raise exception 'Not a thread'; end if;
 select kind into parent_kind from public.channels where id=c.parent_id;
 if parent_kind<>'text' then raise exception 'Use forum post deletion for this thread'; end if;
 select user_id into first_author from public.messages where channel_id=tid order by created_at,id limit 1;
 if not (first_author=auth.uid() or public.has_perm(c.server_id,'manage_messages')
         or public.orbit_has_permission(c.server_id,'manage_threads')) then
  raise exception 'You cannot delete this thread';
 end if;
 delete from public.channels where id=tid;
end $$;

revoke all on function public.create_orbit_thread(uuid,text,text) from public,anon;
revoke all on function public.orbit_archive_thread(uuid,boolean) from public,anon;
revoke all on function public.orbit_delete_text_thread(uuid) from public,anon;
grant execute on function public.create_orbit_thread(uuid,text,text) to authenticated;
grant execute on function public.orbit_archive_thread(uuid,boolean) to authenticated;
grant execute on function public.orbit_delete_text_thread(uuid) to authenticated;
notify pgrst,'reload schema';
commit;