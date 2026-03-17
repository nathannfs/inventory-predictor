import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"
import {
  exchangeOAuthCodeForAccessToken,
  fetchInventorySnapshot,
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

    let initialSyncStatus: "ok" | "skipped" | "failed" = "skipped"

    if (state.orgId) {
      try {
        const snapshot = await fetchInventorySnapshot({
          shop,
          accessToken: session.accessToken,
        })

        if (snapshot.length > 0) {
          const { error: ledgerError } = await supabase
            .from("inventory_ledger")
            .upsert(
              snapshot.map((item) => ({
                organization_id: state.orgId,
                shop_domain: shop,
                inventory_item_id: item.inventoryItemId,
                sku: item.sku,
                product_title: item.productTitle,
                location_id: item.locationId,
                available: item.available,
                unit_cost_amount: item.unitCostAmount,
                unit_cost_currency: item.unitCostCurrency,
                last_shopify_update_at: new Date().toISOString(),
              })),
              {
                onConflict: "organization_id,inventory_item_id,location_id",
              },
            )

          if (ledgerError) {
            throw ledgerError
          }

          const skuSettings = Array.from(
            new Map(snapshot.map((s) => [s.sku, s])).values(),
          ).map((s) => ({
            organization_id: state.orgId,
            sku: s.sku,
            product_title: s.productTitle,
            supplier_lead_time_days: 7,
            safety_stock: 0,
          }))

          if (skuSettings.length > 0) {
            const { error: skuError } = await supabase
              .from("inventory_sku_settings")
              .upsert(skuSettings, { onConflict: "organization_id,sku" })

            if (skuError) {
              throw skuError
            }
          }
        }

        initialSyncStatus = "ok"
      } catch (syncError) {
        initialSyncStatus = "failed"
        console.error("Initial Shopify inventory sync failed:", syncError)
      }
    }

    const target = new URL("/settings", url.origin)
    target.searchParams.set("shopify", "connected")
    target.searchParams.set("sync", initialSyncStatus)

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
