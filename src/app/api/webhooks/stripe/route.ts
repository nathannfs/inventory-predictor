import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import type Stripe from "stripe"
import { getStripe } from "@/lib/stripe/server"

// Opt out of caching so we can use request headers
export const dynamic = "force-dynamic"

/**
 * Webhook Handler: POST /api/webhooks/stripe
 *
 * Processes Stripe webhook events:
 * - checkout.session.completed: Upsert subscription, confirm Split Payment (net_amount_confirmed), activate org if payment confirmed
 * - checkout.session.expired: Mark subscription as incomplete
 * - customer.subscription.deleted: Cancel subscription and deactivate org
 *
 * Security:
 * - Verifies Stripe signature before processing
 * - Uses SUPABASE_SERVICE_ROLE_KEY to bypass RLS (webhook handler only)
 * - Returns generic 400 on bad signature (no internal details leaked)
 *
 * Split Payment (Brazil Law 214/2025):
 * - amount_tax = CBS 0.9% + IBS 0.1% withheld at source by Stripe Tax
 * - amount_subtotal = net amount (customer charge minus tax)
 * - net_amount_confirmed gates organization.status = 'active' transition
 * - See: amount_subtotal in webhook AFTER Stripe Tax has applied deduction
 */
export async function POST(request: Request) {
  try {
    // 1. Read and verify Stripe signature
    const signature = request.headers.get("stripe-signature")
    if (!signature) {
      console.warn("Missing stripe-signature header")
      return new Response(JSON.stringify({ error: "Bad request" }), {
        status: 400,
      })
    }

    const body = await request.text()
    const stripe = getStripe()
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

    if (!webhookSecret) {
      console.error("STRIPE_WEBHOOK_SECRET not configured")
      return new Response(
        JSON.stringify({ error: "Webhook secret not configured" }),
        { status: 500 },
      )
    }

    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err) {
      console.warn(
        "Stripe signature verification failed:",
        err instanceof Error ? err.message : err,
      )
      return new Response(JSON.stringify({ error: "Bad request" }), {
        status: 400,
      })
    }

    // 2. Initialize service-role Supabase client (bypasses RLS)
    // Use SUPABASE_SERVICE_ROLE_KEY to allow webhook to update subscriptions and orgs
    const cookieStore = await cookies()
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      console.error(
        "Missing Supabase environment variables (URL or SERVICE_ROLE_KEY)",
      )
      return new Response(
        JSON.stringify({ error: "Webhook service misconfigured" }),
        { status: 500 },
      )
    }

    const supabase = createServerClient(supabaseUrl, serviceRoleKey, {
      cookies: {
        getAll() {
          return cookieStore
            .getAll()
            .map(({ name, value }) => ({ name, value }))
        },
        setAll(cookies) {
          cookies.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        },
      },
    })

    // 3. Process event based on type
    if (event.type === "checkout.session.completed") {
      await handleCheckoutSessionCompleted(
        event.data.object as Stripe.Checkout.Session,
        supabase,
      )
    } else if (event.type === "checkout.session.expired") {
      await handleCheckoutSessionExpired(
        event.data.object as Stripe.Checkout.Session,
        supabase,
      )
    } else if (event.type === "customer.subscription.deleted") {
      await handleSubscriptionDeleted(
        event.data.object as Stripe.Subscription,
        supabase,
      )
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 })
  } catch (error) {
    console.error("Webhook handler error:", error)
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
    })
  }
}

/**
 * Handle checkout.session.completed
 * Upserts subscription, validates Split Payment, and activates organization
 */
async function handleCheckoutSessionCompleted(
  session: Stripe.Checkout.Session,
  supabase: ReturnType<typeof createServerClient>,
) {
  try {
    // Guard: Only process paid sessions
    if (session.payment_status !== "paid") {
      console.log(
        `Skipping session ${session.id}: payment_status = ${session.payment_status}`,
      )
      return
    }

    // Extract organization ID from metadata
    const orgId = session.metadata?.org_id
    if (!orgId) {
      console.warn(`Session ${session.id} has no org_id in metadata — skipping`)
      return
    }

    // Split Payment (Brazil): Extract amounts
    // amount_tax = CBS 0.9% + IBS 0.1% already withheld by Stripe Tax from customer's charge
    // amount_subtotal = net amount (customer charged - tax)
    const amountTotal = session.amount_total || 0
    const amountSubtotal = session.amount_subtotal || 0
    const amountTax = session.total_details?.amount_tax || 0

    // Split Payment gate: Confirm that net amount is positive and payment succeeded
    const netAmountConfirmed =
      session.payment_status === "paid" && amountSubtotal > 0

    console.log(
      `[Stripe Webhook] Session ${session.id}: org=${orgId}, amountTotal=${amountTotal}, amountSubtotal=${amountSubtotal}, amountTax=${amountTax} (CBS 0.9% + IBS 0.1%), netAmountConfirmed=${netAmountConfirmed}`,
    )

    // Upsert organization_subscriptions record
    const { error: upsertError } = await supabase
      .from("organization_subscriptions")
      .upsert(
        {
          organization_id: orgId,
          stripe_customer_id: session.customer as string,
          stripe_session_id: session.id,
          plan_code: session.metadata?.plan_code || "unknown",
          status: "active",
          net_amount_confirmed: netAmountConfirmed,
          amount_total: amountTotal,
          amount_subtotal: amountSubtotal,
          amount_tax: amountTax,
          currency: session.currency || "brl",
        },
        {
          onConflict: "organization_id,stripe_customer_id",
        },
      )

    if (upsertError) {
      console.error("Failed to upsert subscription:", upsertError)
      return
    }

    // If Split Payment confirmed, activate organization
    // This trigger will be fired by the subscription update (see: sync_organization_status_from_subscription)
    // But we ensure it explicitly as backup
    if (netAmountConfirmed) {
      const { error: updateOrgError } = await supabase
        .from("organizations")
        .update({ status: "active" })
        .eq("id", orgId)
        .select()

      if (updateOrgError) {
        console.error(
          `Failed to activate organization ${orgId}:`,
          updateOrgError,
        )
      } else {
        console.log(
          `[Stripe Webhook] Organization ${orgId} activated (Split Payment confirmed)`,
        )
      }
    }
  } catch (error) {
    console.error("handleCheckoutSessionCompleted error:", error)
  }
}

/**
 * Handle checkout.session.expired
 * Mark subscription as incomplete
 */
async function handleCheckoutSessionExpired(
  session: Stripe.Checkout.Session,
  supabase: ReturnType<typeof createServerClient>,
) {
  try {
    const { error } = await supabase
      .from("organization_subscriptions")
      .update({ status: "incomplete" })
      .eq("stripe_session_id", session.id)

    if (error) {
      console.error("Failed to update expired session:", error)
    } else {
      console.log(`[Stripe Webhook] Session ${session.id} marked as incomplete`)
    }
  } catch (error) {
    console.error("handleCheckoutSessionExpired error:", error)
  }
}

/**
 * Handle customer.subscription.deleted
 * Cancel subscription and deactivate organization
 */
async function handleSubscriptionDeleted(
  subscription: Stripe.Subscription,
  supabase: ReturnType<typeof createServerClient>,
) {
  try {
    // Find the subscription record by Stripe subscription ID
    const { data: subscriptions, error: selectError } = await supabase
      .from("organization_subscriptions")
      .select("organization_id")
      .eq("stripe_subscription_id", subscription.id)
      .limit(1)

    if (selectError || !subscriptions?.length) {
      console.warn(
        `No local subscription found for Stripe ID ${subscription.id}`,
      )
      return
    }

    const orgId = subscriptions[0].organization_id

    // Update subscription status to canceled
    const { error: updateSubError } = await supabase
      .from("organization_subscriptions")
      .update({ status: "canceled" })
      .eq("stripe_subscription_id", subscription.id)

    if (updateSubError) {
      console.error("Failed to cancel subscription:", updateSubError)
      return
    }

    // Deactivate organization
    const { error: updateOrgError } = await supabase
      .from("organizations")
      .update({ status: "inactive" })
      .eq("id", orgId)
      .neq("status", "suspended") // Don't reactivate if suspended

    if (updateOrgError) {
      console.error(
        `Failed to deactivate organization ${orgId}:`,
        updateOrgError,
      )
    } else {
      console.log(
        `[Stripe Webhook] Organization ${orgId} deactivated (subscription deleted)`,
      )
    }
  } catch (error) {
    console.error("handleSubscriptionDeleted error:", error)
  }
}
