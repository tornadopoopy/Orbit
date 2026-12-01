-- @everyone / @here only ping when the sender has the mention_everyone permission (owner and admins always do).
-- Otherwise the text is kept but defused with a zero-width space so nobody gets pinged. Already applied.
create or replace function public.sanitize_mass_mentions() returns trigger
language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if new.content is null or new.content !~* '@(everyone|here)' then return new; end if;
  select server_id into sid from public.channels where id = new.channel_id;
  if sid is null or not public.has_perm(sid, 'mention_everyone') then
    new.content := regexp_replace(new.content, '@(everyone|here)(?![A-Za-z0-9_])', '@' || chr(8203) || '\1', 'gi');
  end if;
  return new;
end $$;
drop trigger if exists messages_sanitize_mentions on public.messages;
create trigger messages_sanitize_mentions before insert or update of content on public.messages
  for each row execute function public.sanitize_mass_mentions();
revoke all on function public.sanitize_mass_mentions() from public, anon, authenticated;
