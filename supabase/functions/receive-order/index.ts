// @ts-nocheck
import { serve } from "https://deno.land/std@0.224.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-api-key",
}

type WebhookStatus = "paid" | "approved" | "active"

interface ReceiveOrderPayload {
  event_id: string
  project_slug: string
  order_id: string
  email: string
  name?: string
  phone?: string
  cpf?: string
  amount?: number
  currency?: string
  payment_method?: string
  status?: WebhookStatus | string
  plan_code?: string
  subscription_id?: string
  payment_type?: "one_time" | "recurring"
  billing_interval?: "day" | "week" | "month" | "year" | null
  billing_interval_count?: number
  paid_at?: string
  metadata?: Record<string, unknown>
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  })
}

function toISODate(value?: string) {
  if (!value) return new Date().toISOString()
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString()
  return parsed.toISOString()
}

function calculateSubscriptionEnd(payload: ReceiveOrderPayload): string | null {
  if (payload.payment_type !== "recurring" || !payload.billing_interval) {
    return null
  }

  const next = new Date()
  const count = payload.billing_interval_count ?? 1

  if (payload.billing_interval === "day") next.setDate(next.getDate() + count)
  if (payload.billing_interval === "week")
    next.setDate(next.getDate() + 7 * count)
  if (payload.billing_interval === "month")
    next.setMonth(next.getMonth() + count)
  if (payload.billing_interval === "year")
    next.setFullYear(next.getFullYear() + count)

  return next.toISOString()
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders })
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" })
  }

  try {
    const webhookSecret = Deno.env.get("WEBHOOK_SECRET")
    const projectSlug = Deno.env.get("PROJECT_SLUG")

    if (!webhookSecret || !projectSlug) {
      return jsonResponse(500, {
        error: "Missing required secrets: WEBHOOK_SECRET and PROJECT_SLUG",
      })
    }

    const suppliedKey =
      req.headers.get("x-api-key") ||
      req.headers.get("authorization")?.replace("Bearer ", "")
    if (!suppliedKey || suppliedKey !== webhookSecret) {
      return jsonResponse(401, { error: "Unauthorized" })
    }

    const payload = (await req.json()) as ReceiveOrderPayload

    if (
      !payload.event_id ||
      !payload.order_id ||
      !payload.email ||
      !payload.project_slug
    ) {
      return jsonResponse(400, {
        error:
          "Missing required fields: event_id, order_id, email, project_slug",
      })
    }

    if (payload.project_slug !== projectSlug) {
      return jsonResponse(400, {
        error: "Invalid project_slug for this project",
      })
    }

    const status = (payload.status ?? "paid").toLowerCase()
    if (!["paid", "approved", "active"].includes(status)) {
      return jsonResponse(202, {
        success: true,
        ignored: true,
        message: `Event ignored for status=${status}`,
      })
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(500, {
        error: "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
      })
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: duplicatedEvent } = await admin
      .from("webhook_events")
      .select("id")
      .eq("event_id", payload.event_id)
      .maybeSingle()

    if (duplicatedEvent) {
      return jsonResponse(200, {
        success: true,
        duplicated: true,
        message: "Event already processed",
      })
    }

    const { data: existingOrder } = await admin
      .from("webhook_events")
      .select("id")
      .eq("order_id", payload.order_id)
      .eq("project_slug", projectSlug)
      .maybeSingle()

    if (existingOrder) {
      return jsonResponse(200, {
        success: true,
        duplicated: true,
        message: "Order already processed",
      })
    }

    const { data: usersPage, error: usersError } =
      await admin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      })

    if (usersError) {
      return jsonResponse(500, { error: usersError.message })
    }

    const existingUser = usersPage.users.find(
      (user) => user.email?.toLowerCase() === payload.email.toLowerCase(),
    )

    let userId = existingUser?.id
    let isNewUser = false

    if (!userId) {
      const randomPassword = `${crypto.randomUUID()}!Aa1`
      const { data: createdUser, error: createUserError } =
        await admin.auth.admin.createUser({
          email: payload.email,
          password: randomPassword,
          email_confirm: true,
          user_metadata: {
            full_name: payload.name ?? null,
            phone: payload.phone ?? null,
            cpf: payload.cpf ?? null,
            project_slug: projectSlug,
          },
        })

      if (createUserError || !createdUser.user) {
        return jsonResponse(500, {
          error: createUserError?.message ?? "Failed to create user",
        })
      }

      userId = createdUser.user.id
      isNewUser = true
    }

    await admin.from("profiles").upsert(
      {
        id: userId,
        full_name: payload.name ?? null,
        email: payload.email,
        phone: payload.phone ?? null,
        cpf: payload.cpf ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    )

    const subscriptionEnd = calculateSubscriptionEnd(payload)

    const { error: subError } = await admin.from("subscriptions").upsert(
      {
        user_id: userId,
        project_slug: projectSlug,
        plan_code: payload.plan_code ?? "default",
        source_project: projectSlug,
        external_subscription_id: payload.subscription_id ?? null,
        status: "active",
        payment_type: payload.payment_type ?? "one_time",
        billing_interval: payload.billing_interval ?? null,
        billing_interval_count: payload.billing_interval_count ?? 1,
        amount: payload.amount ?? null,
        payment_method: payload.payment_method ?? null,
        purchased_at: toISODate(payload.paid_at),
        current_period_end: subscriptionEnd,
        last_order_id: payload.order_id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,project_slug" },
    )

    if (subError) {
      return jsonResponse(500, { error: subError.message })
    }

    const { error: eventError } = await admin.from("webhook_events").insert({
      event_id: payload.event_id,
      order_id: payload.order_id,
      project_slug: projectSlug,
      status: "processed",
      payload,
      processed_at: new Date().toISOString(),
      user_id: userId,
    })

    if (eventError) {
      return jsonResponse(500, { error: eventError.message })
    }

    return jsonResponse(200, {
      success: true,
      project_slug: projectSlug,
      user_id: userId,
      is_new_user: isNewUser,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error"
    return jsonResponse(500, { error: message })
  }
})
