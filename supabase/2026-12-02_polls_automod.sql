-- Orbit: polls + AutoMod blocked words. Already applied to the live project.
create table if not exists public.polls(
  message_id bigint primary key references public.messages(id) on delete cascade,
  question text not null check (char_length(question) between 1 and 300),
  options text[] not null check (cardinality(options) between 2 and 10),
  multi boolean not null default false,
  ends_at timestamptz);
create table if not exists public.poll_votes(
  message_id bigint not null references public.polls(message_id) on delete cascade,
  user_id uuid not null,
  opt int not null check (opt between 0 and 9),
  primary key (message_id, user_id, opt));
alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;
drop policy if exists polls_sel on public.polls;
create policy polls_sel on public.polls for select using (exists(select 1 from public.messages m where m.id = message_id and public.can_see(m.channel_id)));
drop policy if exists pv_sel on public.poll_votes;
create policy pv_sel on public.poll_votes for select using (exists(select 1 from public.messages m where m.id = message_id and public.can_see(m.channel_id)));

create or replace function public.create_poll(cid uuid, q text, opts text[], is_multi boolean, hours int) returns bigint
language plpgsql security definer set search_path = public as $$
declare mid bigint; o text[]; x text;
begin
  if auth.uid() is null or not public.can_see(cid) then raise exception 'You cannot post in this channel'; end if;
  q := left(trim(coalesce(q,'')), 300);
  if q = '' then raise exception 'Ask a question'; end if;
  o := '{}';
  foreach x in array coalesce(opts,'{}') loop
    if length(trim(x)) > 0 then o := o || left(trim(x), 100); end if;
  end loop;
  if cardinality(o) < 2 or cardinality(o) > 10 then raise exception 'A poll needs 2 to 10 options'; end if;
  insert into public.messages(channel_id, user_id, content) values (cid, auth.uid(), '[[poll]]') returning id into mid;
  insert into public.polls(message_id, question, options, multi, ends_at)
    values (mid, q, o, coalesce(is_multi,false), case when coalesce(hours,0) > 0 then now() + make_interval(hours => least(hours, 720)) end);
  return mid;
end $$;

create or replace function public.vote_poll(mid bigint, o int) returns void
language plpgsql security definer set search_path = public as $$
declare p record; ch uuid;
begin
  select * into p from public.polls where message_id = mid;
  if not found then raise exception 'Poll not found'; end if;
  select channel_id into ch from public.messages where id = mid;
  if auth.uid() is null or not public.can_see(ch) then raise exception 'Not allowed'; end if;
  if p.ends_at is not null and p.ends_at < now() then raise exception 'This poll has ended'; end if;
  if o < 0 or o >= cardinality(p.options) then raise exception 'Bad option'; end if;
  if exists(select 1 from public.poll_votes where message_id = mid and user_id = auth.uid() and opt = o) then
    delete from public.poll_votes where message_id = mid and user_id = auth.uid() and opt = o;
  else
    if not p.multi then delete from public.poll_votes where message_id = mid and user_id = auth.uid(); end if;
    insert into public.poll_votes(message_id, user_id, opt) values (mid, auth.uid(), o);
  end if;
end $$;
revoke all on function public.create_poll(uuid,text,text[],boolean,int) from public, anon;
revoke all on function public.vote_poll(bigint,int) from public, anon;
grant execute on function public.create_poll(uuid,text,text[],boolean,int) to authenticated;
grant execute on function public.vote_poll(bigint,int) to authenticated;
alter publication supabase_realtime add table public.polls, public.poll_votes;
alter table public.poll_votes replica identity full;

-- AutoMod: per-server blocked words, enforced on insert (manage_messages exempt)
alter table public.servers add column if not exists blocked_words text[] not null default '{}';
create or replace function public.automod_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare sid uuid; w text; bw text[];
begin
  select server_id into sid from public.channels where id = new.channel_id;
  if sid is null or new.content = '' then return new; end if;
  if public.has_perm(sid, 'manage_messages') then return new; end if;
  select blocked_words into bw from public.servers where id = sid;
  foreach w in array coalesce(bw,'{}') loop
    if w <> '' and position(lower(w) in lower(new.content)) > 0 then
      raise exception 'Your message contains a word that is blocked in this server.';
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists messages_automod on public.messages;
create trigger messages_automod before insert or update of content on public.messages for each row execute function public.automod_check();
