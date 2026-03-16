import { redirect } from "next/navigation"
import { BillingPlans } from "@/features/billing/components/billing-plans"
import type { OrgSubscription } from "@/features/billing/types"
import {
  createSupabaseServerClient,
  resolveRequestOrganization,
} from "@/lib/supabase/server"

/**
 * Billing Page (Server Component)
 * Shows subscription status or plan selection
 */
export default async function BillingPage() {
  // Check authentication and resolve organization
  const organization = await resolveRequestOrganization()
  if (!organization?.orgId) {
    redirect("/sign-in")
  }

  // Fetch organization and subscription data
  const supabase = await createSupabaseServerClient()

  const orgResult = await supabase
    .from("organizations")
    .select("id, name, status")
    .eq("id", organization.orgId)
    .single()

  const subscriptionResult = await supabase
    .from("organization_subscriptions")
    .select("*")
    .eq("organization_id", organization.orgId)
    .order("purchased_at", { ascending: false })
    .limit(1)
    .single()

  const org = orgResult.data as {
    id: string
    name: string
    status: string
  } | null
  const subscription = subscriptionResult.data as OrgSubscription | null

  const isActive = org?.status === "active"
  const hasActiveSubscription = subscription && subscription.status === "active"

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            Billing & Subscription
          </h1>
          <p className="mt-2 text-muted-foreground">
            Manage your organization's subscription and billing information
          </p>
        </div>

        {/* Current Status Card */}
        <div className="mb-8 rounded-lg border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Organization Status
              </p>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {org?.name}
              </p>
            </div>
            <div
              className={`rounded-full px-4 py-2 text-sm font-medium ${
                isActive
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100"
                  : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100"
              }`}
            >
              {isActive ? "Active" : "Inactive"}
            </div>
          </div>

          {hasActiveSubscription && subscription && (
            <div className="mt-6 border-t border-border pt-4">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    PLAN
                  </p>
                  <p className="mt-1 font-semibold text-foreground">
                    {subscription.plan_code}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    STATUS
                  </p>
                  <p className="mt-1 font-semibold capitalize text-foreground">
                    {subscription.status}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    AMOUNT
                  </p>
                  <p className="mt-1 font-semibold text-foreground">
                    {subscription.amount_subtotal
                      ? `R$${(subscription.amount_subtotal / 100).toFixed(2)}`
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    NEXT BILLING
                  </p>
                  <p className="mt-1 font-semibold text-foreground">
                    {subscription.billing_interval || "—"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Upgrade / Plan Selection */}
        {!isActive || !hasActiveSubscription ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <BillingPlans />
          </div>
        ) : (
          <div className="rounded-lg border border-border/50 bg-muted/30 p-6 text-center">
            <p className="text-muted-foreground">
              Your subscription is active and up to date.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              To change your plan, contact our support team.
            </p>
          </div>
        )}

        {/* Split Payment Info (Brazil Law 214/2025) */}
        <div className="mt-8 rounded-lg border border-border/50 bg-muted/30 p-6">
          <h3 className="font-semibold text-foreground">
            📋 Transparent Billing (Brazil Law 214/2025)
          </h3>
          <div className="mt-3 space-y-2 text-sm text-muted-foreground">
            <p>
              • Your subscription is active only after the Split Payment
              confirmation
            </p>
            <p>
              • Stripe Tax automatically handles CBS (0.9%) + IBS (0.1%)
              withholding
            </p>
            <p>
              • You receive the net amount after tax deduction via Split Payment
            </p>
            <p>
              • All calculations are transparent and audit-ready for Brazil
              compliance
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
