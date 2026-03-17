"use server"

import {
  createSupabaseServerClient,
  resolveRequestOrganization,
} from "@/lib/supabase/server"
import {
  type CalculateReorderPointsInput,
  calculateReorderPointsSchema,
  type GeneratePurchaseOrderInput,
  generatePurchaseOrderSchema,
  type ScheduleStockAdjustmentInput,
  scheduleStockAdjustmentSchema,
} from "./schema"
import type { ReorderPointRecommendation } from "./types"

interface SalesRow {
  sku: string
  sales_date: string
  quantity_sold: number
}

interface StockRow {
  sku: string
  available: number
}

interface SkuSettingRow {
  sku: string
  product_title: string | null
  supplier_lead_time_days: number
  safety_stock: number
  reorder_quantity: number | null
}

function calculateDailyVelocityByRegression(series: number[]) {
  if (series.length < 2) {
    return 0
  }

  const cumulativeSeries: number[] = []
  let rolling = 0

  for (const value of series) {
    rolling += value
    cumulativeSeries.push(rolling)
  }

  const n = cumulativeSeries.length
  const sumX = ((n - 1) * n) / 2
  const sumXX = ((n - 1) * n * (2 * n - 1)) / 6

  let sumY = 0
  let sumXY = 0

  for (let index = 0; index < cumulativeSeries.length; index += 1) {
    const y = cumulativeSeries[index]
    sumY += y
    sumXY += index * y
  }

  const denominator = n * sumXX - sumX * sumX
  if (denominator === 0) {
    return 0
  }

  const slope = (n * sumXY - sumX * sumY) / denominator

  return Math.max(0, slope)
}

function buildSeriesByDate({
  rows,
  lookbackDays,
}: {
  rows: SalesRow[]
  lookbackDays: number
}) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const dates: string[] = []
  for (let offset = lookbackDays - 1; offset >= 0; offset -= 1) {
    const date = new Date(today)
    date.setDate(today.getDate() - offset)
    dates.push(date.toISOString().slice(0, 10))
  }

  const salesBySkuByDate = new Map<string, Map<string, number>>()

  for (const row of rows) {
    if (!salesBySkuByDate.has(row.sku)) {
      salesBySkuByDate.set(row.sku, new Map())
    }

    const skuMap = salesBySkuByDate.get(row.sku)
    if (skuMap) {
      skuMap.set(row.sales_date, row.quantity_sold)
    }
  }

  return {
    dates,
    salesBySkuByDate,
  }
}

export async function calculateReorderPointsAction(
  input: Partial<CalculateReorderPointsInput> = {},
): Promise<
  | { success: true; data: ReorderPointRecommendation[] }
  | { success: false; error: string }
> {
  try {
    const validated = calculateReorderPointsSchema.parse(input)
    const organization = await resolveRequestOrganization()

    if (!organization.orgId) {
      return { success: false, error: "Organization context not found" }
    }

    const supabase = await createSupabaseServerClient()

    const salesCutoff = new Date()
    salesCutoff.setHours(0, 0, 0, 0)
    salesCutoff.setDate(salesCutoff.getDate() - (validated.lookbackDays - 1))

    const salesQuery = supabase
      .from("inventory_sales_daily")
      .select("sku,sales_date,quantity_sold")
      .eq("organization_id", organization.orgId)
      .gte("sales_date", salesCutoff.toISOString().slice(0, 10))

    const stockQuery = supabase
      .from("inventory_ledger")
      .select("sku,available")
      .eq("organization_id", organization.orgId)

    const settingsQuery = supabase
      .from("inventory_sku_settings")
      .select(
        "sku,product_title,supplier_lead_time_days,safety_stock,reorder_quantity",
      )
      .eq("organization_id", organization.orgId)

    const [salesResult, stockResult, settingsResult] = await Promise.all([
      salesQuery,
      stockQuery,
      settingsQuery,
    ])

    if (salesResult.error) {
      throw salesResult.error
    }

    if (stockResult.error) {
      throw stockResult.error
    }

    if (settingsResult.error) {
      throw settingsResult.error
    }

    const salesRows = (salesResult.data || []) as SalesRow[]
    const stockRows = (stockResult.data || []) as StockRow[]
    const settingsRows = (settingsResult.data || []) as SkuSettingRow[]

    const { dates, salesBySkuByDate } = buildSeriesByDate({
      rows: salesRows,
      lookbackDays: validated.lookbackDays,
    })

    const currentStockBySku = new Map<string, number>()
    for (const row of stockRows) {
      currentStockBySku.set(
        row.sku,
        (currentStockBySku.get(row.sku) || 0) + row.available,
      )
    }

    const settingsBySku = new Map<string, SkuSettingRow>()
    for (const row of settingsRows) {
      settingsBySku.set(row.sku, row)
    }

    const allSkus = new Set<string>([
      ...Array.from(currentStockBySku.keys()),
      ...Array.from(settingsBySku.keys()),
      ...Array.from(salesBySkuByDate.keys()),
    ])

    const filteredSkus = Array.from(allSkus).filter((sku) => {
      if (!validated.skuSearch) {
        return true
      }

      return sku.toLowerCase().includes(validated.skuSearch.toLowerCase())
    })

    const recommendations = filteredSkus.map((sku) => {
      const salesMap = salesBySkuByDate.get(sku) || new Map<string, number>()
      const series = dates.map((date) => salesMap.get(date) || 0)
      const velocityDaily = calculateDailyVelocityByRegression(series)

      const setting = settingsBySku.get(sku)
      const supplierLeadTimeDays = Math.max(
        0,
        setting?.supplier_lead_time_days || 0,
      )
      const safetyStock = Math.max(0, setting?.safety_stock || 0)

      const reorderPoint = velocityDaily * supplierLeadTimeDays + safetyStock
      const currentStock = Math.max(0, currentStockBySku.get(sku) || 0)
      const stockoutDays =
        velocityDaily > 0 ? currentStock / velocityDaily : null
      const isAtRisk = currentStock <= reorderPoint

      const fallbackOrderQty = Math.ceil(
        Math.max(0, reorderPoint - currentStock),
      )
      const recommendedOrderQty =
        setting?.reorder_quantity && setting.reorder_quantity > 0
          ? setting.reorder_quantity
          : fallbackOrderQty

      return {
        sku,
        productTitle: setting?.product_title || null,
        reorderPoint: Number(reorderPoint.toFixed(2)),
        velocityDaily: Number(velocityDaily.toFixed(4)),
        supplierLeadTimeDays,
        safetyStock,
        currentStock,
        stockoutDays: stockoutDays ? Number(stockoutDays.toFixed(2)) : null,
        isAtRisk,
        recommendedOrderQty,
      } satisfies ReorderPointRecommendation
    })

    const filteredRecommendations = validated.onlyAtRisk
      ? recommendations.filter((item) => item.isAtRisk)
      : recommendations

    const sorted = filteredRecommendations
      .sort((left, right) => {
        if (left.isAtRisk !== right.isAtRisk) {
          return left.isAtRisk ? -1 : 1
        }

        return right.recommendedOrderQty - left.recommendedOrderQty
      })
      .slice(0, validated.limit)

    return { success: true, data: sorted }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to calculate ROP",
    }
  }
}

export async function generatePurchaseOrderDraftAction(
  input: GeneratePurchaseOrderInput,
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const validated = generatePurchaseOrderSchema.parse(input)
    const organization = await resolveRequestOrganization()

    if (!organization.orgId) {
      return { success: false, error: "Organization context not found" }
    }

    const supabase = await createSupabaseServerClient()

    type PurchaseOrderInsert = {
      organization_id: string
      sku: string
      suggested_quantity: number
      status: "draft"
    }

    const purchaseOrderData: PurchaseOrderInsert = {
      organization_id: organization.orgId,
      sku: validated.sku,
      suggested_quantity: validated.suggestedQuantity,
      status: "draft",
    }

    // Casting is temporary until Supabase table inference is fully regenerated.
    const { error } = await (
      supabase.from("inventory_purchase_orders") as unknown as {
        insert: (
          values: PurchaseOrderInsert,
        ) => Promise<{ error: { message: string } | null }>
      }
    ).insert(purchaseOrderData)

    if (error) {
      throw error
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to generate purchase order",
    }
  }
}

export async function scheduleStockAdjustmentAction(
  input: ScheduleStockAdjustmentInput,
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const validated = scheduleStockAdjustmentSchema.parse(input)
    const organization = await resolveRequestOrganization()

    if (!organization.orgId) {
      return { success: false, error: "Organization context not found" }
    }

    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    type ScheduledAdjustmentInsert = {
      organization_id: string
      sku: string
      quantity_delta: number
      scheduled_for: string
      reason: string | null
      inventory_item_id: string | null
      location_id: string | null
      source: "manual" | "agentic" | "shopify-sync"
      status: "pending"
      created_by: string | null
    }

    const adjustmentData: ScheduledAdjustmentInsert = {
      organization_id: organization.orgId,
      sku: validated.sku,
      quantity_delta: validated.quantityDelta,
      scheduled_for: validated.scheduledFor,
      reason: validated.reason || null,
      inventory_item_id: validated.inventoryItemId || null,
      location_id: validated.locationId || null,
      source: validated.source,
      status: "pending",
      created_by: user?.id || null,
    }

    const { error } = await (
      supabase.from("inventory_scheduled_adjustments") as unknown as {
        insert: (
          values: ScheduledAdjustmentInsert,
        ) => Promise<{ error: { message: string } | null }>
      }
    ).insert(adjustmentData)

    if (error) {
      throw error
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to schedule stock adjustment",
    }
  }
}

export async function getShopifyConnectionsAction(): Promise<
  | {
      success: true
      data: { id: string; shopDomain: string; connectedAt: string }[]
    }
  | { success: false; error: string }
> {
  try {
    const organization = await resolveRequestOrganization()

    if (!organization.orgId) {
      return { success: false, error: "Organization context not found" }
    }

    const supabase = await createSupabaseServerClient()

    const { data, error } = await supabase
      .from("shopify_connections")
      .select("id, shop_domain, created_at")
      .eq("organization_id", organization.orgId)
      .order("created_at", { ascending: false })

    if (error) throw error

    return {
      success: true,
      data: (data || []).map((row) => ({
        id: row.id,
        shopDomain: row.shop_domain,
        connectedAt: row.created_at,
      })),
    }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch Shopify connections",
    }
  }
}
