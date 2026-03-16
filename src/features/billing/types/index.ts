import type { Database } from "@/lib/supabase/types"

type OrganizationSubscriptionRow =
  Database["public"]["Tables"]["organization_subscriptions"]["Row"]

export interface OrgSubscription extends OrganizationSubscriptionRow {
  // Extended with computed or related fields as needed
}

export interface BillingPlan {
  lookupKey: string
  name: string
  description?: string
  unitAmount: number // in cents
  currency: string
  interval: "day" | "week" | "month" | "year"
  intervalCount: number
}
