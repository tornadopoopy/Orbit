begin;
create or replace function public.verified_server_owners(ids uuid[]) returns table(user_id uuid) language sql stable security definer set search_path=public as $$ select distinct s.owner_id from public.servers s where s.verified is true and s.owner_id=any(ids) and auth.uid() is not null $$;
revoke all on function public.verified_server_owners(uuid[]) from public,anon;
grant execute on function public.verified_server_owners(uuid[]) to authenticated;
create table if not exists public.orbit_audit (id bigint generated always as identity primary key, server_id uuid not null, actor uuid, action text not null, target text, created_at timestamptz not null default now());
alter table public.orbit_audit enable row level security;
revoke all on public.orbit_audit from public,anon,authenticated;
grant select on public.orbit_audit to authenticated;
drop policy if exists orbit_audit_read on public.orbit_audit;
create policy orbit_audit_read on public.orbit_audit for select to authenticated using (public.has_perm(server_id,'manage_server') or exists(select 1 from public.servers s where s.id=server_id and s.owner_id=auth.uid()));
create or replace function public.orbit_audit_trigger() returns trigger language plpgsql security definer set search_path=public as $$
declare j jsonb; sid uuid;
begin
 if TG_OP='DELETE' then j=to_jsonb(old); else j=to_jsonb(new); end if;
 sid=(case when TG_TABLE_NAME='servers' then j->>'id' else j->>'server_id' end)::uuid;
 if sid is not null then insert into public.orbit_audit(server_id,actor,action,target) values(sid,auth.uid(),TG_TABLE_NAME||' '||lower(TG_OP),coalesce(j->>'name',j->>'user_id',j->>'id')); end if;
 return null;
end $$;
revoke all on function public.orbit_audit_trigger() from public,anon,authenticated;
do $$ declare t text; begin foreach t in array array['servers','channels','roles','member_roles','members','channel_categories'] loop execute format('drop trigger if exists orbit_audit_change on public.%I',t); execute format('create trigger orbit_audit_change after insert or update or delete on public.%I for each row execute function public.orbit_audit_trigger()',t); end loop; end $$;
notify pgrst,'reload schema';
commit;