-- Add billing status to organizations
ALTER TABLE public.organizations
ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'inactive'
CHECK (status IN ('inactive', 'active', 'suspended', 'canceled'));

-- Create organization_subscriptions table for Stripe billing
CREATE TABLE IF NOT EXISTS public.organization_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  stripe_customer_id text NOT NULL,
  stripe_session_id text UNIQUE,
  stripe_subscription_id text,
  plan_code text NOT NULL,
  
  -- Status tracking for split payment (Brazil law 214/2025)
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'canceled', 'incomplete')),
  
  -- Split Payment Gate: Only update org.status to 'active' after net_amount_confirmed = true
  -- This ensures CBS 0.9% + IBS 0.1% withheld amount is confirmed by Stripe
  net_amount_confirmed boolean NOT NULL DEFAULT false,
  
  -- Amount tracking in cents
  amount_total integer,                 -- Gross amount (customer charged)
  amount_subtotal integer,              -- Net amount (what merchant receives after tax)
  amount_tax integer,                   -- CBC + IBS withheld at source (Split Payment)
  
  currency text NOT NULL DEFAULT 'brl',
  billing_interval text CHECK (billing_interval IS NULL OR billing_interval IN ('day', 'week', 'month', 'year')),
  billing_interval_count integer DEFAULT 1,
  current_period_end timestamptz,
  
  purchased_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  UNIQUE(organization_id, stripe_customer_id)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_organization_subscriptions_organization_id 
  ON public.organization_subscriptions(organization_id);
CREATE INDEX IF NOT EXISTS idx_organization_subscriptions_stripe_customer_id 
  ON public.organization_subscriptions(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_organization_subscriptions_stripe_session_id 
  ON public.organization_subscriptions(stripe_session_id);

-- Trigger for updated_at
CREATE TRIGGER on_organization_subscriptions_updated
BEFORE UPDATE ON public.organization_subscriptions
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- RLS Policies for organization_subscriptions
ALTER TABLE public.organization_subscriptions ENABLE ROW LEVEL SECURITY;

-- SELECT: Org members with viewer+ can see subscription
CREATE POLICY "organization_subscriptions_select_for_org_members"
ON public.organization_subscriptions
FOR SELECT
TO authenticated
USING (
  public.has_role_on_org(organization_id, 'viewer')
);

-- INSERT: Only service role (webhook)
CREATE POLICY "organization_subscriptions_insert_service_role"
ON public.organization_subscriptions
FOR INSERT
TO service_role
WITH CHECK (true);

-- UPDATE: Only service role (webhook)
CREATE POLICY "organization_subscriptions_update_service_role"
ON public.organization_subscriptions
FOR UPDATE
TO service_role
USING (true)
WITH CHECK (true);

-- DELETE: Only service role
CREATE POLICY "organization_subscriptions_delete_service_role"
ON public.organization_subscriptions
FOR DELETE
TO service_role
USING (true);

-- Trigger to sync organization.status when subscription status changes
CREATE OR REPLACE FUNCTION public.sync_organization_status_from_subscription()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update organization.status to 'active' only if:
  -- 1. subscription status = 'active'
  -- 2. net_amount_confirmed = true (Split Payment gate)
  IF NEW.status = 'active' AND NEW.net_amount_confirmed = true THEN
    UPDATE public.organizations
    SET status = 'active'
    WHERE id = NEW.organization_id;
  ELSIF NEW.status IN ('canceled', 'incomplete') THEN
    UPDATE public.organizations
    SET status = 'inactive'
    WHERE id = NEW.organization_id AND status != 'suspended';
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger on insert or update of organization_subscriptions
CREATE TRIGGER on_organization_subscription_status_change
AFTER INSERT OR UPDATE ON public.organization_subscriptions
FOR EACH ROW
EXECUTE FUNCTION public.sync_organization_status_from_subscription();
