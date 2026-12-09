-- Orbit webhook delivery: apply AFTER 2026-12-03_orbit_integrations.sql.
-- Edge Function alone has the service role key. Tokens are never sent to a browser RPC.
begin;

alter table public.messages add column if not exists orbit_webhook_id uuid;
alter table public.messages add column if not exists orbit_webhook_name text;
alter table public.messages add column if not exists orbit_webhook_avatar text;

-- Permit displaying a webhook even after its credential is revoked/deleted.
create index if not exists messages_orbit_webhook_id_idx on public.messages(orbit_webhook_id)
 where orbit_webhook_id is not null;

-- Owner profile is only a valid foreign-key anchor for existing messages; the sender
-- is explicitly labelled a webhook, not presented as the owner.
create or replace function public.orbit_webhook_deliver(
 hook_id uuid, hook_secret text, body text, avatar text default null
) returns bigint
language plpgsql security definer set search_path=public
as $$
declare h record; c record; blocked text[]; word text;
        msg text; mid bigint; interval_s integer;
begin
 -- The function is service_role only; regular user sessions cannot deliver.
 if auth.role() <> 'service_role' then raise exception 'Forbidden' using errcode='42501'; end if;
 if hook_id is null or hook_secret is null or length(hook_secret)<>64 or
    hook_secret !~ '^[0-9a-fA-F]{64}$' then
   raise exception 'Invalid webhook credentials' using errcode='28000';
 end if;

 -- The row lock serializes concurrent sends to the same webhook.
 select * into h from public.orbit_webhooks where id=hook_id for update;
 if not found or h.secret_hash is distinct from sha256(convert_to(lower(hook_secret),'UTF8')) then
   raise exception 'Invalid webhook credentials' using errcode='28000';
 end if;
 select * into c from public.channels where id=h.channel_id;
 if not found or c.server_id is distinct from h.server_id or
    c.kind<>'text' or coalesce(c.read_only,false) or
    coalesce(c.orbit_private,false) then
   raise exception 'Webhook channel unavailable' using errcode='42501';
 end if;
 if not exists(select 1 from public.members m
               where m.server_id=h.server_id and m.user_id=h.owner_id) then
   raise exception 'Webhook owner is no longer a server member' using errcode='42501';
 end if;
 if exists(select 1 from public.server_bans b
           where b.server_id=h.server_id and b.user_id=h.owner_id) then
   raise exception 'Webhook owner is banned' using errcode='42501';
 end if;
 if exists(select 1 from public.members m where m.server_id=h.server_id
            and m.user_id=h.owner_id and m.timeout_until>now()) then
   raise exception 'Webhook owner is timed out' using errcode='42501';
 end if;

 msg := btrim(coalesce(body,''));
 if char_length(msg)<1 or char_length(msg)>2000 then
   raise exception 'Message must contain 1-2000 characters' using errcode='22023';
 end if;
 if msg ~* '@(everyone|here)\M' then
   raise exception 'Mass mentions are not allowed from webhooks' using errcode='22023';
 end if;
 select s.blocked_words into blocked from public.servers s where s.id=h.server_id;
 foreach word in array coalesce(blocked,'{}'::text[]) loop
   if word<>'' and position(lower(word) in lower(msg))>0 then
     raise exception 'Message blocked by AutoMod' using errcode='22023';
   end if;
 end loop;
 interval_s:=greatest(1,coalesce(c.slowmode,0));
 if h.last_sent is not null and now()<h.last_sent+make_interval(secs=>interval_s) then
   raise exception 'Webhook rate limited' using errcode='P0001';
 end if;
 -- Only allow small, HTTPS avatar images. No attachments/embeds/role pings.
 if avatar is not null and (char_length(avatar)>500 or avatar !~ '^https://[^[:space:]]+$') then
   raise exception 'Avatar must be an HTTPS URL under 500 characters' using errcode='22023';
 end if;

 perform set_config('orbit.webhook_delivery',h.id::text,true);
 -- Create a message under the creator's FK id while the database marks it
 -- as an application message. Existing message insert triggers still execute.
 -- Auth context is service_role, so explicit validations above enforce
 -- a stricter policy before the existing insert triggers execute.
 insert into public.messages(channel_id,user_id,content,orbit_webhook_id,orbit_webhook_name,orbit_webhook_avatar)
 values(h.channel_id,h.owner_id,msg,h.id,h.name,avatar)
 returning id into mid;
 update public.orbit_webhooks set last_sent=now() where id=h.id;
 perform set_config('orbit.webhook_delivery','',true);
 return mid;
end $$;

revoke all on function public.orbit_webhook_deliver(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.orbit_webhook_deliver(uuid,text,text,text) to service_role;

-- Block forged webhook attribution, including edits to existing webhook posts.
create or replace function public.orbit_webhook_guard()
returns trigger language plpgsql set search_path=public as $$
begin
 if auth.role()<>'service_role' or
    coalesce(current_setting('orbit.webhook_delivery',true),'')<>coalesce(new.orbit_webhook_id::text,'') then
   if tg_op='INSERT' and (new.orbit_webhook_id is not null or
                        new.orbit_webhook_name is not null or new.orbit_webhook_avatar is not null)
   then raise exception 'Webhook messages are server-only' using errcode='42501'; end if;
   if tg_op='UPDATE' and (
      new.orbit_webhook_id is distinct from old.orbit_webhook_id or
      new.orbit_webhook_name is distinct from old.orbit_webhook_name or
      new.orbit_webhook_avatar is distinct from old.orbit_webhook_avatar)
   then raise exception 'Webhook identity cannot be changed' using errcode='42501'; end if;
 end if;
 return new;
end $$;
drop trigger if exists orbit_webhook_guard on public.messages;
create trigger orbit_webhook_guard before insert or update on public.messages
 for each row execute function public.orbit_webhook_guard();
revoke all on function public.orbit_webhook_guard() from public,anon,authenticated;

-- Fix existing INSERT triggers: using only auth.uid() is not meaningful for
-- service-role posts, but webhook content must never get staff exemptions.
create or replace function public.automod_check()
returns trigger language plpgsql security definer set search_path=public as $$
declare sid uuid; w text; bw text[];
begin
 select server_id into sid from public.channels where id=new.channel_id;
 if sid is null or new.content='' then return new; end if;
 if new.orbit_webhook_id is null and public.has_perm(sid,'manage_messages') then return new; end if;
 select blocked_words into bw from public.servers where id=sid;
 foreach w in array coalesce(bw,'{}'::text[]) loop
   if w<>'' and position(lower(w) in lower(new.content))>0 then
     raise exception 'Your message contains a word that is blocked in this server.';
   end if;
 end loop;
 return new;
end $$;

create or replace function public.enforce_channel_rules()
returns trigger language plpgsql security definer set search_path=public as $$
declare c record; last_at timestamptz; editor boolean;
begin
 select server_id,kind,read_only,slowmode,orbit_archived,orbit_private into c
 from public.channels where id=new.channel_id;
 if not found then raise exception 'Channel not found'; end if;
 if c.server_id is null then return new; end if;
 if new.orbit_webhook_id is not null then
   if tg_op<>'INSERT' then return new; end if;
   if auth.role()<>'service_role' or c.kind<>'text' or c.read_only or c.orbit_private then
     raise exception 'Webhook cannot send here' using errcode='42501';
   end if;
   if new.attachment is not null then raise exception 'Webhook attachments are disabled'; end if;
   if new.content ~* '@(everyone|here)\M' then raise exception 'Webhook mass mentions are disabled'; end if;
   return new; -- token, membership, automod, rate limits checked in orbit_webhook_deliver
 end if;
 if not public.is_member(c.server_id) then raise exception 'Not a member of this server'; end if;
 editor:=public.has_perm(c.server_id,'manage_messages');
 if c.kind='thread' then
   if c.orbit_archived then raise exception 'This thread is archived'; end if;
   if not (editor or public.orbit_has_permission(c.server_id,'send_messages_in_threads')) then
     raise exception 'You cannot reply in threads'; end if;
 elsif not (editor or public.orbit_has_permission(c.server_id,'send_messages')) then
   raise exception 'You cannot send messages in this channel'; end if;
 if not editor then
   if c.kind in ('announcement','rules','forum') or c.read_only then
     raise exception 'You do not have permission to send messages in this channel'; end if;
   if c.slowmode>0 then
     select max(created_at) into last_at from public.messages
       where channel_id=new.channel_id and user_id=new.user_id;
     if last_at is not null and now()-last_at<make_interval(secs=>c.slowmode) then
       raise exception 'Slowmode is on. Wait a moment before sending another message'; end if;
   end if;
 end if;
 if new.attachment is not null and
    not (editor or public.orbit_has_permission(c.server_id,'attach_files')) then
   raise exception 'You cannot attach files'; end if;
 if coalesce(new.content,'') ~* '@(everyone|here)\M'
    and not (editor or public.orbit_has_permission(c.server_id,'mention_everyone')) then
   raise exception 'You cannot mention everyone or here'; end if;
 return new;
end $$;

-- Ensure normal-user updates cannot transform webhook messages into user messages.
create or replace function public.orbit_webhook_guard_existing()
returns trigger language plpgsql set search_path=public as $$
begin
 if auth.role()<>'service_role' and old.orbit_webhook_id is not null then
   raise exception 'Webhook messages cannot be edited' using errcode='42501';
 end if;
 return new;
end $$;
drop trigger if exists orbit_webhook_guard_existing on public.messages;
create trigger orbit_webhook_guard_existing before update on public.messages
 for each row execute function public.orbit_webhook_guard_existing();

notify pgrst,'reload schema';
commit;
