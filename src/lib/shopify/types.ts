export const SHOPIFY_API_VERSION = "2026-01"

export interface ShopifyOAuthSession {
  accessToken: string
  scope: string
}

export interface ShopifyInventoryItem {
  id: string
  sku: string | null
  tracked: boolean
  productTitle: string | null
  unitCost: {
    amount: string
    currencyCode: string
  } | null
}

export interface ShopifyInventoryLevelSnapshot {
  inventoryItemId: string
  sku: string
  productTitle: string | null
  locationId: string
  available: number
  unitCostAmount: number | null
  unitCostCurrency: string | null
}

export interface ShopifyInventoryItemsResponse {
  items: ShopifyInventoryItem[]
  pageInfo: {
    hasNextPage: boolean
    endCursor: string | null
  }
}

export interface ShopifyGraphQLError {
  message: string
}

export interface ShopifyGraphQLResponse<TData> {
  data?: TData
  errors?: ShopifyGraphQLError[]
}
