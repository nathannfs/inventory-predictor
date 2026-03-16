import { z } from "zod"

export const billingCurrencySchema = z
  .string()
  .trim()
  .length(3)
  .toUpperCase()
  .default("BRL")

export const checkoutLookupKeySchema = z
  .string()
  .trim()
  .min(1, "Plan lookup key is required")

export const createCheckoutSessionSchema = z
  .object({
    lookupKey: checkoutLookupKeySchema.describe(
      "Stripe price lookup key (e.g., 'pro_mensal')",
    ),
    currency: billingCurrencySchema.describe(
      "ISO 4217 currency code (e.g., 'BRL', 'USD'). Defaults to BRL.",
    ),
  })
  .strict()

export const updateSubscriptionStatusSchema = z
  .object({
    organizationId: z.uuid(),
    subscriptionStatus: z.enum(["pending", "active", "canceled", "incomplete"]),
    netAmountConfirmed: z.boolean().default(false),
  })
  .strict()

export const checkoutSessionResultSchema = z.object({
  success: z.boolean(),
  clientSecret: z.string().optional(),
  error: z.string().optional(),
})

export type CreateCheckoutSessionInput = z.input<
  typeof createCheckoutSessionSchema
>
export type NormalizedCreateCheckoutSessionInput = z.output<
  typeof createCheckoutSessionSchema
>
export type UpdateSubscriptionStatusInput = z.infer<
  typeof updateSubscriptionStatusSchema
>
export type CheckoutSessionResult = z.infer<typeof checkoutSessionResultSchema>
