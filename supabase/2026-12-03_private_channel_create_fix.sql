begin;
-- Evaluate the actual row, including INSERT RETURNING, rather than re-querying an invisible new row.
drop policy if exists orbit_channel_restrict on public.channels;
create policy orbit_channel_restrict on public.channels as restrictive for select to public using (
 not orbit_private or (
 auth.uid() is not null and (
 public.has_perm(server_id,'manage_channels') or
 exists(select 1 from public.servers s where s.id=channels.server_id and s.owner_id=auth.uid()) or
 (public.is_member(server_id) and (auth.uid()=any(orbit_allowed_users) or exists(select 1 from public.member_roles mr where mr.server_id=channels.server_id and mr.user_id=auth.uid() and mr.role_id=any(channels.orbit_allowed_roles))))
 )));
notify pgrst,'reload schema';
commit;