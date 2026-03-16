-- Shopify integration + inventory prediction foundation

CREATE TABLE IF NOT EXISTS public.shopify_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  shop_domain text NOT NULL UNIQUE,
  access_token text NOT NULL,
  scopes text[] NOT NULL DEFAULT '{}'::text[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inventory_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  shop_domain text,
  inventory_item_id text NOT NULL,
  sku text NOT NULL,
  location_id text NOT NULL,
  available integer NOT NULL DEFAULT 0,
  unit_cost_amount numeric(12, 2),
  unit_cost_currency text,
  last_shopify_update_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inventory_ledger_unique_item_location UNIQUE (organization_id, inventory_item_id, location_id)
);

CREATE INDEX IF NOT EXISTS idx_inventory_ledger_org_sku
  ON public.inventory_ledger USING btree (organization_id, sku);

CREATE TABLE IF NOT EXISTS public.inventory_sales_daily (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  sku text NOT NULL,
  sales_date date NOT NULL,
  quantity_sold integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inventory_sales_daily_unique UNIQUE (organization_id, sku, sales_date)
);

CREATE INDEX IF NOT EXISTS idx_inventory_sales_daily_org_date
  ON public.inventory_sales_daily USING btree (organization_id, sales_date DESC);

CREATE TABLE IF NOT EXISTS public.inventory_sku_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  sku text NOT NULL,
  supplier_lead_time_days integer NOT NULL DEFAULT 7,
  safety_stock integer NOT NULL DEFAULT 0,
  reorder_quantity integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inventory_sku_settings_unique UNIQUE (organization_id, sku)
);

CREATE TABLE IF NOT EXISTS public.inventory_purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  sku text NOT NULL,
  suggested_quantity integer NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'canceled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventory_purchase_orders_org_status
  ON public.inventory_purchase_orders USING btree (organization_id, status);

DROP TRIGGER IF EXISTS on_shopify_connections_updated ON public.shopify_connections;
CREATE TRIGGER on_shopify_connections_updated
  BEFORE UPDATE ON public.shopify_connections
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS on_inventory_ledger_updated ON public.inventory_ledger;
CREATE TRIGGER on_inventory_ledger_updated
  BEFORE UPDATE ON public.inventory_ledger
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS on_inventory_sales_daily_updated ON public.inventory_sales_daily;
CREATE TRIGGER on_inventory_sales_daily_updated
  BEFORE UPDATE ON public.inventory_sales_daily
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS on_inventory_sku_settings_updated ON public.inventory_sku_settings;
CREATE TRIGGER on_inventory_sku_settings_updated
  BEFORE UPDATE ON public.inventory_sku_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS on_inventory_purchase_orders_updated ON public.inventory_purchase_orders;
CREATE TRIGGER on_inventory_purchase_orders_updated
  BEFORE UPDATE ON public.inventory_purchase_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.shopify_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_sales_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_sku_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_purchase_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS shopify_connections_select_admin ON public.shopify_connections;
CREATE POLICY shopify_connections_select_admin
  ON public.shopify_connections
  FOR SELECT
  TO authenticated
  USING (
    organization_id IS NOT NULL
    AND public.has_role_on_org(organization_id, 'admin')
  );

DROP POLICY IF EXISTS shopify_connections_service_role_all ON public.shopify_connections;
CREATE POLICY shopify_connections_service_role_all
  ON public.shopify_connections
  AS PERMISSIVE
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS inventory_ledger_select_member ON public.inventory_ledger;
CREATE POLICY inventory_ledger_select_member
  ON public.inventory_ledger
  FOR SELECT
  TO authenticated
  USING (public.has_role_on_org(organization_id, 'viewer'));

DROP POLICY IF EXISTS inventory_ledger_service_role_all ON public.inventory_ledger;
CREATE POLICY inventory_ledger_service_role_all
  ON public.inventory_ledger
  AS PERMISSIVE
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS inventory_sales_daily_select_member ON public.inventory_sales_daily;
CREATE POLICY inventory_sales_daily_select_member
  ON public.inventory_sales_daily
  FOR SELECT
  TO authenticated
  USING (public.has_role_on_org(organization_id, 'viewer'));

DROP POLICY IF EXISTS inventory_sales_daily_admin_write ON public.inventory_sales_daily;
CREATE POLICY inventory_sales_daily_admin_write
  ON public.inventory_sales_daily
  FOR ALL
  TO authenticated
  USING (public.has_role_on_org(organization_id, 'admin'))
  WITH CHECK (public.has_role_on_org(organization_id, 'admin'));

DROP POLICY IF EXISTS inventory_sku_settings_select_member ON public.inventory_sku_settings;
CREATE POLICY inventory_sku_settings_select_member
  ON public.inventory_sku_settings
  FOR SELECT
  TO authenticated
  USING (public.has_role_on_org(organization_id, 'viewer'));

DROP POLICY IF EXISTS inventory_sku_settings_admin_write ON public.inventory_sku_settings;
CREATE POLICY inventory_sku_settings_admin_write
  ON public.inventory_sku_settings
  FOR ALL
  TO authenticated
  USING (public.has_role_on_org(organization_id, 'admin'))
  WITH CHECK (public.has_role_on_org(organization_id, 'admin'));

DROP POLICY IF EXISTS inventory_purchase_orders_select_member ON public.inventory_purchase_orders;
CREATE POLICY inventory_purchase_orders_select_member
  ON public.inventory_purchase_orders
  FOR SELECT
  TO authenticated
  USING (public.has_role_on_org(organization_id, 'viewer'));

DROP POLICY IF EXISTS inventory_purchase_orders_admin_write ON public.inventory_purchase_orders;
CREATE POLICY inventory_purchase_orders_admin_write
  ON public.inventory_purchase_orders
  FOR ALL
  TO authenticated
  USING (public.has_role_on_org(organization_id, 'admin'))
  WITH CHECK (public.has_role_on_org(organization_id, 'admin'));
