"use client"

import { useMutation, useQuery } from "@tanstack/react-query"
import { useOrganization } from "@/hooks/use-organization"
import { useToast } from "@/hooks/use-toast"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import { createCheckoutSessionAction } from "../actions"
import type { CreateCheckoutSessionInput } from "../schema"
import type { OrgSubscription } from "../types"

/**
 * Hook: Create a Stripe Checkout Session
 * Calls the server action and handles the response
 */
export function useCreateCheckoutSession() {
  const { toast } = useToast()

  return useMutation({
    mutationFn: async (input: CreateCheckoutSessionInput) => {
      const result = await createCheckoutSessionAction(input)
      if (!result.success || !result.clientSecret) {
        throw new Error(result.error || "Failed to create checkout session")
      }
      return result.clientSecret
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to create checkout",
      )
    },
  })
}

/**
 * Hook: Fetch the current organization's subscription
 * Returns the active or pending subscription, if any
 */
export function useOrgSubscription() {
  const supabase = createSupabaseBrowserClient()
  const { orgId } = useOrganization()

  return useQuery({
    queryKey: ["org_subscription", orgId],
    queryFn: async (): Promise<OrgSubscription | null> => {
      if (!orgId) return null

      const { data, error } = await supabase
        .from("organization_subscriptions")
        .select("*")
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false })
        .limit(1)
        .single()

      if (error && error.code !== "PGRST116") {
        // PGRST116 = no rows found (ok)
        console.error("useOrgSubscription error:", error)
        return null
      }

      return (data as unknown as OrgSubscription) || null
    },
    enabled: !!orgId,
  })
}

/**
 * Hook: Fetch the organization's billing status
 * Checks if the org has an active subscription
 */
export function useOrgBillingStatus() {
  const supabase = createSupabaseBrowserClient()
  const { orgId } = useOrganization()

  return useQuery({
    queryKey: ["org_billing_status", orgId],
    queryFn: async (): Promise<{
      isActive: boolean
      status?: string
    } | null> => {
      if (!orgId) return null

      const { data, error } = await supabase
        .from("organizations")
        .select("status")
        .eq("id", orgId)
        .single()

      if (error) {
        console.error("useOrgBillingStatus error:", error)
        return null
      }

      const org = data as unknown as { status: string } | null
      return {
        isActive: org?.status === "active",
        status: org?.status,
      }
    },
    enabled: !!orgId,
  })
}
