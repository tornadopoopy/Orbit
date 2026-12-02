-- Unique usernames (case-insensitive), display-name impersonation protection, username reservations,
-- and realtime publication for live profile/server updates. Already applied.
create table if not exists public.username_reservations(
  lname text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  until timestamptz not null
);
alter table public.username_reservations enable row level security;

create or replace function public.check_profile_names() returns trigger
language plpgsql security definer set search_path = public as $$
declare ln text; ld text;
begin
  new.username := btrim(new.username);
  new.display_name := nullif(btrim(coalesce(new.display_name,'')), '');
  ln := lower(new.username); ld := lower(coalesce(new.display_name,''));
  if tg_op = 'INSERT' or new.username is distinct from old.username then
    if tg_op = 'UPDATE' and new.username !~ '^[A-Za-z0-9_.]{3,20}$' then
      raise exception 'Usernames are 3-20 characters: letters, numbers, _ or .';
    end if;
    if exists(select 1 from profiles p where p.id <> new.id and (lower(p.username) = ln or lower(coalesce(p.display_name,'')) = ln))
       or exists(select 1 from username_reservations r where r.lname = ln and r.user_id <> new.id and r.until > now()) then
      raise exception 'That username is taken.';
    end if;
    if tg_op = 'UPDATE' then
      insert into username_reservations(lname, user_id, until) values (lower(old.username), old.id, now() + interval '90 days')
        on conflict (lname) do update set user_id = excluded.user_id, until = excluded.until;
      delete from username_reservations where lname = ln and user_id = new.id;
    end if;
  end if;
  if new.display_name is not null and (tg_op = 'INSERT' or new.display_name is distinct from old.display_name) then
    if exists(select 1 from profiles p where p.id <> new.id and (lower(p.username) = ld or lower(coalesce(p.display_name,'')) = ld))
       or exists(select 1 from username_reservations r where r.lname = ld and r.user_id <> new.id and r.until > now()) then
      raise exception 'That display name is taken.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_check_names on public.profiles;
create trigger profiles_check_names before insert or update of username, display_name on public.profiles
  for each row execute function public.check_profile_names();
revoke all on function public.check_profile_names() from public, anon, authenticated;
create unique index if not exists profiles_username_lower_key on public.profiles (lower(username));

create or replace function public.username_available(n text) returns boolean
language sql security definer stable set search_path = public as $$
  select not exists(select 1 from profiles p where lower(p.username) = lower(btrim(n)) or lower(coalesce(p.display_name,'')) = lower(btrim(n)))
     and not exists(select 1 from username_reservations r where r.lname = lower(btrim(n)) and r.until > now() and r.user_id is distinct from auth.uid());
$$;
grant execute on function public.username_available(text) to anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['profiles','channels','channel_categories','servers','members','friendships','roles','member_roles','server_emojis','server_stickers'] loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
