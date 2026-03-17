import { randomBytes } from "node:crypto"
import { NextResponse } from "next/server"
import { buildShopifyOAuthUrl } from "@/lib/shopify"

export const dynamic = "force-dynamic"

const DEFAULT_SCOPES = ["read_inventory", "read_products"]

function resolveCanonicalAppOrigin(requestUrl: URL) {
  const configuredUrl =
    process.env.SHOPIFY_APP_URL ||
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL

  if (configuredUrl) {
    try {
      return new URL(configuredUrl).origin
    } catch {
      throw new Error("SHOPIFY_APP_URL is invalid")
    }
  }

  return requestUrl.origin
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const shop = url.searchParams.get("shop")
  const orgId = url.searchParams.get("orgId")
  const debug = url.searchParams.get("debug") === "1"

  if (!shop) {
    const settingsUrl = new URL("/settings", url.origin)
    settingsUrl.searchParams.set("connect", "shopify")
    settingsUrl.searchParams.set("error", "missing-shop")
    return NextResponse.redirect(settingsUrl)
  }

  const statePayload = {
    nonce: randomBytes(16).toString("hex"),
    orgId,
  }

  const state = Buffer.from(JSON.stringify(statePayload)).toString("base64url")
  try {
    const canonicalOrigin = resolveCanonicalAppOrigin(url)
    const redirectUri = new URL(
      "/api/shopify/oauth/callback",
      canonicalOrigin,
    ).toString()

    const authUrl = buildShopifyOAuthUrl({
      shop,
      redirectUri,
      state,
      scopes: DEFAULT_SCOPES,
    })

    if (debug) {
      return NextResponse.json({
        canonicalOrigin,
        redirectUri,
        authUrl,
        shop,
      })
    }

    return NextResponse.redirect(authUrl)
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to build Shopify OAuth URL",
      },
      { status: 400 },
    )
  }
}
