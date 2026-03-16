import { createClient } from "@supabase/supabase-js"
import { verifyShopifyWebhookSignature } from "@/lib/shopify"

export const dynamic = "force-dynamic"

interface InventoryLevelUpdatePayload {
  inventory_item_id: number
  location_id: number
  available: number
  updated_at?: string
}

export async function POST(request: Request) {
  const startedAt = performance.now()

  try {
    const payload = await request.text()
    const topic = request.headers.get("x-shopify-topic")
    const shopDomain = request.headers.get("x-shopify-shop-domain")
    const webhookSignature = request.headers.get("x-shopify-hmac-sha256")

    if (
      !verifyShopifyWebhookSignature({ payload, signature: webhookSignature })
    ) {
      return new Response(
        JSON.stringify({ error: "Invalid webhook signature" }),
        {
          status: 401,
        },
      )
    }

    if (topic !== "inventory_levels/update") {
      return new Response(JSON.stringify({ ok: true, ignored: true }), {
        status: 202,
      })
    }

    if (!shopDomain) {
      return new Response(JSON.stringify({ error: "Missing shop domain" }), {
        status: 400,
      })
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Supabase not configured" }),
        {
          status: 500,
        },
      )
    }

    const data = JSON.parse(payload) as InventoryLevelUpdatePayload

    if (
      typeof data.inventory_item_id !== "number" ||
      typeof data.location_id !== "number" ||
      typeof data.available !== "number"
    ) {
      return new Response(
        JSON.stringify({ error: "Invalid inventory payload" }),
        {
          status: 400,
        },
      )
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey)

    const { data: connection, error: connectionError } = await supabase
      .from("shopify_connections")
      .select("organization_id")
      .eq("shop_domain", shopDomain)
      .limit(1)
      .maybeSingle()

    if (connectionError || !connection?.organization_id) {
      return new Response(
        JSON.stringify({ error: "Shopify connection not found" }),
        {
          status: 404,
        },
      )
    }

    const inventoryItemId = String(data.inventory_item_id)
    const locationId = String(data.location_id)

    const { error: upsertError } = await supabase
      .from("inventory_ledger")
      .upsert(
        {
          organization_id: connection.organization_id,
          shop_domain: shopDomain,
          inventory_item_id: inventoryItemId,
          sku: `inventory-item-${inventoryItemId}`,
          location_id: locationId,
          available: data.available,
          last_shopify_update_at: data.updated_at || new Date().toISOString(),
        },
        {
          onConflict: "organization_id,inventory_item_id,location_id",
        },
      )

    if (upsertError) {
      throw upsertError
    }

    const elapsedMs = performance.now() - startedAt

    return new Response(
      JSON.stringify({
        ok: true,
        topic,
        latencyMs: Number(elapsedMs.toFixed(2)),
        targetSlaMs: 200,
      }),
      { status: 200 },
    )
  } catch (error) {
    console.error("Shopify inventory webhook failed:", error)
    return new Response(
      JSON.stringify({ error: "Webhook processing failed" }),
      {
        status: 500,
      },
    )
  }
}
