-- Local persistence for future stock adjustments (Shopify scheduledChanges replacement)

CREATE TABLE IF NOT EXISTS public.inventory_scheduled_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  sku text NOT NULL,
  inventory_item_id text,
  location_id text,
  quantity_delta integer NOT NULL,
  scheduled_for timestamptz NOT NULL,
  reason text,
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'agentic', 'shopify-sync')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'applied', 'canceled')),
  applied_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventory_scheduled_adjustments_org_schedule
  ON public.inventory_scheduled_adjustments USING btree (organization_id, scheduled_for);

CREATE INDEX IF NOT EXISTS idx_inventory_scheduled_adjustments_org_sku
  ON public.inventory_scheduled_adjustments USING btree (organization_id, sku);

DROP TRIGGER IF EXISTS on_inventory_scheduled_adjustments_updated ON public.inventory_scheduled_adjustments;
CREATE TRIGGER on_inventory_scheduled_adjustments_updated
  BEFORE UPDATE ON public.inventory_scheduled_adjustments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.inventory_scheduled_adjustments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS inventory_scheduled_adjustments_select_member ON public.inventory_scheduled_adjustments;
CREATE POLICY inventory_scheduled_adjustments_select_member
  ON public.inventory_scheduled_adjustments
  FOR SELECT
  TO authenticated
  USING (public.has_role_on_org(organization_id, 'viewer'));

DROP POLICY IF EXISTS inventory_scheduled_adjustments_admin_write ON public.inventory_scheduled_adjustments;
CREATE POLICY inventory_scheduled_adjustments_admin_write
  ON public.inventory_scheduled_adjustments
  FOR ALL
  TO authenticated
  USING (public.has_role_on_org(organization_id, 'admin'))
  WITH CHECK (public.has_role_on_org(organization_id, 'admin'));

DROP POLICY IF EXISTS inventory_scheduled_adjustments_service_role_all ON public.inventory_scheduled_adjustments;
CREATE POLICY inventory_scheduled_adjustments_service_role_all
  ON public.inventory_scheduled_adjustments
  AS PERMISSIVE
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
