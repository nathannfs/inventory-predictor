import { createHmac, timingSafeEqual } from "node:crypto"
import {
  SHOPIFY_API_VERSION,
  type ShopifyGraphQLResponse,
  type ShopifyInventoryItem,
  type ShopifyInventoryItemsResponse,
  type ShopifyInventoryLevelSnapshot,
  type ShopifyOAuthSession,
} from "@/lib/shopify/types"

function normalizeShopDomain(shop: string) {
  const cleaned = shop.trim().toLowerCase()
  const withSuffix = cleaned.endsWith(".myshopify.com")
    ? cleaned
    : `${cleaned}.myshopify.com`

  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(withSuffix)) {
    throw new Error("Invalid Shopify shop domain")
  }

  return withSuffix
}

function getShopifyApiKey() {
  const apiKey = process.env.SHOPIFY_API_KEY
  if (!apiKey) {
    throw new Error("SHOPIFY_API_KEY is not configured")
  }

  return apiKey
}

function getShopifyApiSecret() {
  const apiSecret = process.env.SHOPIFY_API_SECRET
  if (!apiSecret) {
    throw new Error("SHOPIFY_API_SECRET is not configured")
  }

  return apiSecret
}

export function buildShopifyOAuthUrl({
  shop,
  redirectUri,
  state,
  scopes,
}: {
  shop: string
  redirectUri: string
  state: string
  scopes: string[]
}) {
  const normalizedShop = normalizeShopDomain(shop)
  const apiKey = getShopifyApiKey()

  const params = new URLSearchParams({
    client_id: apiKey,
    scope: scopes.join(","),
    redirect_uri: redirectUri,
    state,
  })

  return `https://${normalizedShop}/admin/oauth/authorize?${params.toString()}`
}

export async function exchangeOAuthCodeForAccessToken({
  shop,
  code,
}: {
  shop: string
  code: string
}): Promise<ShopifyOAuthSession> {
  const normalizedShop = normalizeShopDomain(shop)
  const apiKey = getShopifyApiKey()
  const apiSecret = getShopifyApiSecret()

  const response = await fetch(
    `https://${normalizedShop}/admin/oauth/access_token`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: apiKey,
        client_secret: apiSecret,
        code,
      }),
      cache: "no-store",
    },
  )

  if (!response.ok) {
    throw new Error(`Failed to exchange OAuth token (${response.status})`)
  }

  const json = (await response.json()) as {
    access_token?: string
    scope?: string
  }

  if (!json.access_token || !json.scope) {
    throw new Error("Invalid OAuth response from Shopify")
  }

  return {
    accessToken: json.access_token,
    scope: json.scope,
  }
}

export function verifyShopifyOAuthCallback(
  queryParams: URLSearchParams,
  rawQuery: string,
) {
  const hmac = queryParams.get("hmac")
  if (!hmac) {
    return false
  }

  const apiSecret = getShopifyApiSecret()

  const params = new URLSearchParams(rawQuery)
  params.delete("hmac")
  params.sort()

  const message = params.toString()
  const digest = createHmac("sha256", apiSecret).update(message).digest("hex")

  const digestBuffer = Buffer.from(digest, "utf8")
  const hmacBuffer = Buffer.from(hmac, "utf8")

  if (digestBuffer.length !== hmacBuffer.length) {
    return false
  }

  return timingSafeEqual(digestBuffer, hmacBuffer)
}

export function verifyShopifyWebhookSignature({
  payload,
  signature,
}: {
  payload: string
  signature: string | null
}) {
  if (!signature) {
    return false
  }

  const secret = process.env.SHOPIFY_WEBHOOK_SECRET
  if (!secret) {
    throw new Error("SHOPIFY_WEBHOOK_SECRET is not configured")
  }

  const digest = createHmac("sha256", secret).update(payload).digest("base64")
  const digestBuffer = Buffer.from(digest, "utf8")
  const signatureBuffer = Buffer.from(signature, "utf8")

  if (digestBuffer.length !== signatureBuffer.length) {
    return false
  }

  return timingSafeEqual(digestBuffer, signatureBuffer)
}

export async function shopifyAdminGraphQL<TData>({
  shop,
  accessToken,
  query,
  variables,
}: {
  shop: string
  accessToken: string
  query: string
  variables?: Record<string, unknown>
}): Promise<TData> {
  const normalizedShop = normalizeShopDomain(shop)

  const response = await fetch(
    `https://${normalizedShop}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": accessToken,
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
    },
  )

  if (!response.ok) {
    throw new Error(`Shopify GraphQL request failed (${response.status})`)
  }

  const payload = (await response.json()) as ShopifyGraphQLResponse<TData>

  if (payload.errors?.length) {
    throw new Error(payload.errors[0]?.message || "Shopify GraphQL error")
  }

  if (!payload.data) {
    throw new Error("Shopify GraphQL returned empty data")
  }

  return payload.data
}

interface InventoryItemsQueryData {
  inventoryItems: {
    edges: Array<{
      cursor: string
      node: ShopifyInventoryItem
    }>
    pageInfo: {
      hasNextPage: boolean
      endCursor: string | null
    }
  }
}

interface InventoryLevelNode {
  location: {
    id: string
  } | null
  quantities: Array<{
    name: string
    quantity: number
  }>
}

interface InventoryItemsWithLevelsQueryData {
  inventoryItems: {
    edges: Array<{
      cursor: string
      node: Omit<ShopifyInventoryItem, "productTitle"> & {
        variant: {
          product: {
            title: string
          }
        } | null
        inventoryLevels: {
          edges: Array<{
            node: InventoryLevelNode
          }>
        }
      }
    }>
    pageInfo: {
      hasNextPage: boolean
      endCursor: string | null
    }
  }
}

function extractShopifyGidTail(gid: string) {
  const parts = gid.split("/")
  return parts[parts.length - 1] || gid
}

export async function fetchInventoryItems({
  shop,
  accessToken,
  first = 100,
  after,
}: {
  shop: string
  accessToken: string
  first?: number
  after?: string
}): Promise<ShopifyInventoryItemsResponse> {
  const query = `#graphql
    query InventoryItems($first: Int!, $after: String) {
      inventoryItems(first: $first, after: $after) {
        edges {
          cursor
          node {
            id
            sku
            tracked
            # DO NOT use scheduledChanges: deprecated and removed in Jul/2026.
            unitCost {
              amount
              currencyCode
            }
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  `

  const data = await shopifyAdminGraphQL<InventoryItemsQueryData>({
    shop,
    accessToken,
    query,
    variables: {
      first,
      after,
    },
  })

  return {
    items: data.inventoryItems.edges.map((edge) => edge.node),
    pageInfo: data.inventoryItems.pageInfo,
  }
}

export async function fetchInventorySnapshot({
  shop,
  accessToken,
  pageSize = 100,
  maxPages = 20,
}: {
  shop: string
  accessToken: string
  pageSize?: number
  maxPages?: number
}): Promise<ShopifyInventoryLevelSnapshot[]> {
  const items: ShopifyInventoryLevelSnapshot[] = []

  let after: string | undefined
  let hasNextPage = true
  let page = 0

  while (hasNextPage && page < maxPages) {
    const query = `#graphql
      query InventorySnapshot($first: Int!, $after: String) {
        inventoryItems(first: $first, after: $after) {
          edges {
            cursor
            node {
              id
              sku
              tracked
              unitCost {
                amount
                currencyCode
              }
              variant {
                product {
                  title
                }
              }
              inventoryLevels(first: 50) {
                edges {
                  node {
                    location {
                      id
                    }
                    quantities(names: ["available"]) {
                      name
                      quantity
                    }
                  }
                }
              }
            }
          }
          pageInfo {
            hasNextPage
            endCursor
          }
        }
      }
    `

    const data = await shopifyAdminGraphQL<InventoryItemsWithLevelsQueryData>({
      shop,
      accessToken,
      query,
      variables: {
        first: pageSize,
        after,
      },
    })

    for (const edge of data.inventoryItems.edges) {
      const item = edge.node
      if (!item.tracked) {
        continue
      }

      const inventoryItemId = extractShopifyGidTail(item.id)
      const sku = item.sku?.trim() || `inventory-item-${inventoryItemId}`
      const productTitle = item.variant?.product?.title?.trim() || null

      for (const levelEdge of item.inventoryLevels.edges) {
        const level = levelEdge.node
        const locationId = level.location?.id
          ? extractShopifyGidTail(level.location.id)
          : "unknown"

        const availableQty =
          level.quantities.find((entry) => entry.name === "available")
            ?.quantity || 0

        items.push({
          inventoryItemId,
          sku,
          productTitle,
          locationId,
          available: availableQty,
          unitCostAmount: item.unitCost ? Number(item.unitCost.amount) : null,
          unitCostCurrency: item.unitCost?.currencyCode || null,
        })
      }
    }

    hasNextPage = data.inventoryItems.pageInfo.hasNextPage
    after = data.inventoryItems.pageInfo.endCursor || undefined
    page += 1
  }

  return items
}
