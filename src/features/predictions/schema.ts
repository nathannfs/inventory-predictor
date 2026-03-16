import { z } from "zod"

export const calculateReorderPointsSchema = z.object({
  lookbackDays: z.number().int().min(30).max(180).default(90),
  skuSearch: z.string().trim().max(120).optional(),
  onlyAtRisk: z.boolean().default(false),
  limit: z.number().int().min(1).max(200).default(50),
})

export const generatePurchaseOrderSchema = z.object({
  sku: z.string().trim().min(1).max(120),
  suggestedQuantity: z.number().int().min(1).max(100_000),
})

export const scheduleStockAdjustmentSchema = z.object({
  sku: z.string().trim().min(1).max(120),
  quantityDelta: z
    .number()
    .int()
    .refine((value) => value !== 0, {
      message: "quantityDelta must be different from zero",
    }),
  scheduledFor: z.iso.datetime(),
  reason: z.string().trim().max(250).optional(),
  inventoryItemId: z.string().trim().max(120).optional(),
  locationId: z.string().trim().max(120).optional(),
  source: z.enum(["manual", "agentic", "shopify-sync"]).default("agentic"),
})

export type CalculateReorderPointsInput = z.infer<
  typeof calculateReorderPointsSchema
>
export type GeneratePurchaseOrderInput = z.infer<
  typeof generatePurchaseOrderSchema
>
export type ScheduleStockAdjustmentInput = z.infer<
  typeof scheduleStockAdjustmentSchema
>
