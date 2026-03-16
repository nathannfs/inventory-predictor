CREATE OR REPLACE FUNCTION public.current_org_subdomain()
RETURNS text
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT nullif(
    coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-org-subdomain',
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.current_org_id()
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  WITH request_context AS (
    SELECT nullif(
      coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-org-id',
      ''
    ) AS org_id_text
  )
  SELECT CASE
    WHEN org_id_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      THEN org_id_text::uuid
    ELSE NULL
  END
  FROM request_context;
$$;

CREATE OR REPLACE FUNCTION public.role_rank(role_name text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE role_name
    WHEN 'viewer' THEN 1
    WHEN 'member' THEN 2
    WHEN 'admin' THEN 3
    WHEN 'owner' THEN 4
    ELSE 0
  END;
$$;

CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  owner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organizations_slug_format CHECK (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$')
);

CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT public.current_org_id() REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organization_members_role_check CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  CONSTRAINT organization_members_unique UNIQUE (organization_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  phone text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.user_profiles (user_id, full_name, email, phone, avatar_url, created_at, updated_at)
SELECT
  profiles.id,
  profiles.full_name,
  profiles.email,
  profiles.phone,
  profiles.avatar_url,
  profiles.created_at,
  profiles.updated_at
FROM public.profiles AS profiles
ON CONFLICT (user_id) DO UPDATE
SET
  full_name = EXCLUDED.full_name,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  avatar_url = EXCLUDED.avatar_url,
  updated_at = EXCLUDED.updated_at;

CREATE INDEX IF NOT EXISTS idx_organization_members_organization_id
  ON public.organization_members USING btree (organization_id);

CREATE INDEX IF NOT EXISTS idx_organization_members_user_id
  ON public.organization_members USING btree (user_id);

CREATE OR REPLACE FUNCTION public.handle_organization_owner_membership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (NEW.id, NEW.owner_user_id, 'owner')
  ON CONFLICT (organization_id, user_id) DO UPDATE
  SET role = 'owner', updated_at = now();

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_org_id_by_slug(org_slug text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT organizations.id
  FROM public.organizations AS organizations
  WHERE organizations.slug = org_slug
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_role_on_org(org_id uuid, required_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members AS organization_members
    WHERE organization_members.organization_id = org_id
      AND organization_members.user_id = (SELECT auth.uid())
      AND public.role_rank(organization_members.role) >= public.role_rank(required_role)
  );
$$;

REVOKE ALL ON FUNCTION public.resolve_org_id_by_slug(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_org_id_by_slug(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.has_role_on_org(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role_on_org(uuid, text) TO authenticated;

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS organizations_select_member ON public.organizations;
CREATE POLICY organizations_select_member
  ON public.organizations
  FOR SELECT
  USING (public.has_role_on_org(id, 'viewer'));

DROP POLICY IF EXISTS organizations_insert_owner ON public.organizations;
CREATE POLICY organizations_insert_owner
  ON public.organizations
  FOR INSERT
  WITH CHECK (((SELECT auth.uid()) = owner_user_id));

DROP POLICY IF EXISTS organizations_update_admin ON public.organizations;
CREATE POLICY organizations_update_admin
  ON public.organizations
  FOR UPDATE
  USING (public.has_role_on_org(id, 'admin'))
  WITH CHECK (public.has_role_on_org(id, 'admin'));

DROP POLICY IF EXISTS organizations_delete_owner ON public.organizations;
CREATE POLICY organizations_delete_owner
  ON public.organizations
  FOR DELETE
  USING (public.has_role_on_org(id, 'owner'));

DROP POLICY IF EXISTS organization_members_select_scoped ON public.organization_members;
CREATE POLICY organization_members_select_scoped
  ON public.organization_members
  FOR SELECT
  USING (((SELECT auth.uid()) = user_id) OR public.has_role_on_org(organization_id, 'admin'));

DROP POLICY IF EXISTS organization_members_insert_admin ON public.organization_members;
CREATE POLICY organization_members_insert_admin
  ON public.organization_members
  FOR INSERT
  WITH CHECK (
    public.has_role_on_org(organization_id, 'admin')
    AND (
      role <> 'owner'
      OR public.has_role_on_org(organization_id, 'owner')
    )
  );

DROP POLICY IF EXISTS organization_members_update_admin ON public.organization_members;
CREATE POLICY organization_members_update_admin
  ON public.organization_members
  FOR UPDATE
  USING (public.has_role_on_org(organization_id, 'admin'))
  WITH CHECK (
    public.has_role_on_org(organization_id, 'admin')
    AND (
      role <> 'owner'
      OR public.has_role_on_org(organization_id, 'owner')
    )
  );

DROP POLICY IF EXISTS organization_members_delete_admin ON public.organization_members;
CREATE POLICY organization_members_delete_admin
  ON public.organization_members
  FOR DELETE
  USING (
    public.has_role_on_org(organization_id, 'admin')
    AND (
      role <> 'owner'
      OR public.has_role_on_org(organization_id, 'owner')
    )
  );

DROP POLICY IF EXISTS user_profiles_select_own ON public.user_profiles;
CREATE POLICY user_profiles_select_own
  ON public.user_profiles
  FOR SELECT
  USING (((SELECT auth.uid()) = user_id));

DROP POLICY IF EXISTS user_profiles_insert_own ON public.user_profiles;
CREATE POLICY user_profiles_insert_own
  ON public.user_profiles
  FOR INSERT
  WITH CHECK (((SELECT auth.uid()) = user_id));

DROP POLICY IF EXISTS user_profiles_update_own ON public.user_profiles;
CREATE POLICY user_profiles_update_own
  ON public.user_profiles
  FOR UPDATE
  USING (((SELECT auth.uid()) = user_id))
  WITH CHECK (((SELECT auth.uid()) = user_id));

DROP POLICY IF EXISTS user_profiles_delete_own ON public.user_profiles;
CREATE POLICY user_profiles_delete_own
  ON public.user_profiles
  FOR DELETE
  USING (((SELECT auth.uid()) = user_id));

DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own
  ON public.profiles
  FOR SELECT
  USING (((SELECT auth.uid()) = id));

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own
  ON public.profiles
  FOR UPDATE
  USING (((SELECT auth.uid()) = id))
  WITH CHECK (((SELECT auth.uid()) = id));

DROP POLICY IF EXISTS subscriptions_select_own ON public.subscriptions;
CREATE POLICY subscriptions_select_own
  ON public.subscriptions
  FOR SELECT
  USING (((SELECT auth.uid()) = user_id));

DROP POLICY IF EXISTS webhook_events_select_own ON public.webhook_events;
CREATE POLICY webhook_events_select_own
  ON public.webhook_events
  FOR SELECT
  USING (((SELECT auth.uid()) = user_id));

DROP TRIGGER IF EXISTS on_organizations_updated ON public.organizations;
CREATE TRIGGER on_organizations_updated
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS on_organization_members_updated ON public.organization_members;
CREATE TRIGGER on_organization_members_updated
  BEFORE UPDATE ON public.organization_members
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS on_user_profiles_updated ON public.user_profiles;
CREATE TRIGGER on_user_profiles_updated
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS on_organization_created_sync_owner ON public.organizations;
CREATE TRIGGER on_organization_created_sync_owner
  AFTER INSERT ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_organization_owner_membership();