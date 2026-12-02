-- Orbit: Media channels + free, team-awarded profile badges.
-- Run this migration in your Supabase SQL Editor before using the new Media channel type.
-- No Nitro, subscriptions or payments.
ALTER TABLE public.channels DROP CONSTRAINT IF EXISTS channels_kind_check;
ALTER TABLE public.channels ADD CONSTRAINT channels_kind_check
  CHECK (kind IN ('text','voice','announcement','rules','forum','thread','media'));

CREATE TABLE IF NOT EXISTS public.profile_badges (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge text NOT NULL CHECK (badge IN ('verified','staff','bug_hunter','contributor','event_host')),
  awarded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id,badge)
);
ALTER TABLE public.profile_badges ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.profile_badges FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.profile_badges TO authenticated;
DROP POLICY IF EXISTS profile_badges_view ON public.profile_badges;
CREATE POLICY profile_badges_view ON public.profile_badges FOR SELECT
  TO authenticated USING (true);
-- There are deliberately NO INSERT, UPDATE, or DELETE policies for app users.
-- Badges are awarded in the SQL editor by an administrator (or service role).
-- Example (replace the UUID with a real public.profiles.id):
-- INSERT INTO public.profile_badges (user_id,badge)
-- VALUES ('00000000-0000-0000-0000-000000000000','bug_hunter')
-- ON CONFLICT DO NOTHING;
-- "Orbit Member", "Early Member", and "Server Owner" are calculated
-- from public profile data and do not require awarding.
