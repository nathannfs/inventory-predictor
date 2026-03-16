import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"
import {
  exchangeOAuthCodeForAccessToken,
  verifyShopifyOAuthCallback,
} from "@/lib/shopify"

export const dynamic = "force-dynamic"

interface OAuthState {
  nonce: string
  orgId?: string | null
}

function decodeState(state: string | null): OAuthState | null {
  if (!state) {
    return null
  }

  try {
    const payload = Buffer.from(state, "base64url").toString("utf8")
    return JSON.parse(payload) as OAuthState
  } catch {
    return null
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const rawQuery = url.searchParams.toString()
  const shop = url.searchParams.get("shop")
  const code = url.searchParams.get("code")
  const state = decodeState(url.searchParams.get("state"))

  if (!shop || !code || !state) {
    return NextResponse.json(
      { error: "Missing OAuth callback parameters" },
      { status: 400 },
    )
  }

  if (!verifyShopifyOAuthCallback(url.searchParams, rawQuery)) {
    return NextResponse.json(
      { error: "Invalid OAuth signature" },
      { status: 401 },
    )
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { error: "Supabase service role is not configured" },
      { status: 500 },
    )
  }

  try {
    const session = await exchangeOAuthCodeForAccessToken({ shop, code })

    const supabase = createClient(supabaseUrl, serviceRoleKey)

    const { error } = await supabase.from("shopify_connections").upsert(
      {
        organization_id: state.orgId,
        shop_domain: shop,
        access_token: session.accessToken,
        scopes: session.scope.split(","),
      },
      {
        onConflict: "shop_domain",
      },
    )

    if (error) {
      throw error
    }

    const target = new URL("/settings", url.origin)
    target.searchParams.set("shopify", "connected")

    return NextResponse.redirect(target)
  } catch (error) {
    console.error("Shopify OAuth callback failed:", error)
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to connect Shopify",
      },
      { status: 500 },
    )
  }
}
