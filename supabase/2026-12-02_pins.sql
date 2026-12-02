-- Orbit: pinned messages. Already applied to the live project.
alter table public.messages add column if not exists pinned boolean not null default false;
create index if not exists messages_pinned_idx on public.messages(channel_id) where pinned;
create or replace function public.set_pinned(mid bigint, v boolean) returns void
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select ch.server_id, ch.dm_users into c from public.messages m join public.channels ch on ch.id = m.channel_id where m.id = mid;
  if not found then raise exception 'Message not found'; end if;
  if c.server_id is null then
    if not (auth.uid() = any(c.dm_users)) then raise exception 'Not allowed'; end if;
  elsif not public.has_perm(c.server_id, 'manage_messages') then
    raise exception 'You need the Manage Messages permission to pin';
  end if;
  update public.messages set pinned = v where id = mid;
end $$;
revoke all on function public.set_pinned(bigint,boolean) from public, anon;
grant execute on function public.set_pinned(bigint,boolean) to authenticated;
