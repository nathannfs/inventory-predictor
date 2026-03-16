"use server"

import { headers } from "next/headers"
import { getStripe } from "@/lib/stripe/server"
import {
  createSupabaseServerClient,
  resolveRequestOrganization,
} from "@/lib/supabase/server"
import type { CreateCheckoutSessionInput } from "./schema"
import { createCheckoutSessionSchema } from "./schema"

/**
 * Server Action: Create a Stripe Checkout Session with:
 * - Embedded checkout UI (ui_mode: 'embedded')
 * - Subscription mode with adaptive_pricing and tax_id_collection
 * - Automatic tax calculation for Brazil (CBS 0.9% + IBS 0.1%)
 * - Dynamic price resolution via lookup_key
 */
export async function createCheckoutSessionAction(
  input: CreateCheckoutSessionInput,
): Promise<{ success: boolean; clientSecret?: string; error?: string }> {
  try {
    // 1. Validate input
    const validated = createCheckoutSessionSchema.parse(input)

    // 2. Check authentication and resolve organization
    const organization = await resolveRequestOrganization()
    if (!organization?.orgId) {
      return { success: false, error: "Organization context not found" }
    }

    // 3. Get Stripe instance
    const stripe = getStripe()

    // 4. Resolve price by lookup_key
    const prices = await stripe.prices.list({
      lookup_keys: [validated.lookupKey],
      expand: ["data.product"],
      limit: 1,
    })

    if (!prices.data.length) {
      return {
        success: false,
        error: `Price not found for lookup key: ${validated.lookupKey}`,
      }
    }

    const price = prices.data[0]
    const priceId = price.id

    // 5. Get or create Stripe customer linked to organization
    const customers = await stripe.customers.search({
      query: `metadata["org_id"]:"${organization.orgId}"`,
      limit: 1,
    })

    let customerId: string
    if (customers.data.length > 0) {
      customerId = customers.data[0].id
    } else {
      const newCustomer = await stripe.customers.create({
        metadata: {
          org_id: organization.orgId,
          org_subdomain: organization.orgSubdomain || "unknown",
        },
      })
      customerId = newCustomer.id
    }

    // 6. Get return URL from request headers
    const headersList = await headers()
    const protocol = headersList.get("x-forwarded-proto") || "https"
    const host = headersList.get("host") || "localhost:3000"
    const returnUrl = `${protocol}://${host}/billing?session_id={CHECKOUT_SESSION_ID}`

    // 7. Create embedded checkout session
    // Automatic Tax: Stripe Tax will detect Brazil IP and apply CBS 0.9% + IBS 0.1%
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      ui_mode: "embedded",
      mode: "subscription",
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      // Adaptive pricing: Allow customers to select their currency at checkout
      adaptive_pricing: {
        enabled: true,
      },
      // Tax ID collection: Required for Brazil CNPJ/CPF
      tax_id_collection: {
        enabled: true,
      },
      // Automatic tax: Stripe Tax handles Brazil CBS 0.9% + IBS 0.1%
      // Requires Dashboard configuration: Enable Stripe Tax, add Brazil CNPJ, set tax_code on products
      automatic_tax: {
        enabled: true,
      },
      currency: (validated.currency || "brl").toLowerCase(),
      metadata: {
        org_id: organization.orgId,
        plan_code: validated.lookupKey,
      },
      return_url: returnUrl,
    })

    if (!session.client_secret) {
      return {
        success: false,
        error: "Failed to create checkout session",
      }
    }

    // 8. Upsert pending subscription record to track checkout flow
    // Using type casting because organization_subscriptions table types
    // may not be fully inferred by Supabase's type system
    const supabase = await createSupabaseServerClient()

    type OrgSubscriptionInsert = {
      organization_id: string
      stripe_customer_id: string
      stripe_session_id: string
      plan_code: string
      status: string
      net_amount_confirmed: boolean
      currency: string
    }

    const subscriptionData: OrgSubscriptionInsert = {
      organization_id: organization.orgId,
      stripe_customer_id: customerId,
      stripe_session_id: session.id,
      plan_code: validated.lookupKey,
      status: "pending",
      net_amount_confirmed: false, // Split Payment gate: closed until webhook confirms
      currency: (validated.currency || "brl").toLowerCase(),
    }

    await (
      supabase.from("organization_subscriptions") as unknown as {
        upsert: (
          values: OrgSubscriptionInsert,
          options: { onConflict: string },
        ) => Promise<{ error: { message: string } | null }>
      }
    ).upsert(subscriptionData, {
      onConflict: "organization_id,stripe_customer_id",
    })

    return {
      success: true,
      clientSecret: session.client_secret,
    }
  } catch (error) {
    console.error("createCheckoutSessionAction error:", error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to create checkout session",
    }
  }
}
