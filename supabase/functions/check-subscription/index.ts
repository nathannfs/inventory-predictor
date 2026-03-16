// @ts-nocheck
import { serve } from "https://deno.land/std@0.224.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
}

interface CheckSubscriptionPayload {
  project_slug?: string
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  })
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders })
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" })
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")
    const projectSlugFromEnv = Deno.env.get("PROJECT_SLUG")

    if (!supabaseUrl || !anonKey) {
      return jsonResponse(500, {
        error: "Missing SUPABASE_URL or SUPABASE_ANON_KEY",
      })
    }

    const authHeader =
      req.headers.get("Authorization") ?? req.headers.get("authorization")
    if (!authHeader) {
      return jsonResponse(401, { error: "Missing Authorization header" })
    }

    const client = createClient(supabaseUrl, anonKey, {
      global: {
        headers: {
          Authorization: authHeader,
        },
      },
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: authData, error: authError } = await client.auth.getUser()
    if (authError || !authData.user) {
      return jsonResponse(401, { error: "Unauthorized" })
    }

    const body = (await req
      .json()
      .catch(() => ({}))) as CheckSubscriptionPayload
    const requestedProjectSlug = body.project_slug ?? projectSlugFromEnv

    if (!requestedProjectSlug) {
      return jsonResponse(400, { error: "project_slug is required" })
    }

    if (projectSlugFromEnv && requestedProjectSlug !== projectSlugFromEnv) {
      return jsonResponse(400, {
        error: "project_slug does not match project configuration",
      })
    }

    const nowIso = new Date().toISOString()

    const { data: subscription, error: subError } = await client
      .from("subscriptions")
      .select("status, plan_code, current_period_end, project_slug")
      .eq("user_id", authData.user.id)
      .eq("project_slug", requestedProjectSlug)
      .eq("status", "active")
      .or(`current_period_end.is.null,current_period_end.gte.${nowIso}`)
      .maybeSingle()

    if (subError) {
      return jsonResponse(500, { error: subError.message })
    }

    if (!subscription) {
      return jsonResponse(200, {
        subscribed: false,
        project_slug: requestedProjectSlug,
        status: "inactive",
        plan_code: null,
        subscription_end: null,
      })
    }

    return jsonResponse(200, {
      subscribed: true,
      project_slug: requestedProjectSlug,
      status: subscription.status,
      plan_code: subscription.plan_code,
      subscription_end: subscription.current_period_end,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error"
    return jsonResponse(500, { error: message })
  }
})
