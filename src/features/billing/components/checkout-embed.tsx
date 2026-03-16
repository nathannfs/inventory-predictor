"use client"

import {
  EmbeddedCheckout,
  EmbeddedCheckoutProvider,
} from "@stripe/react-stripe-js"
import { useEffect, useRef, useState } from "react"
import { loadStripeClient } from "@/lib/stripe/client"
import { useCreateCheckoutSession } from "../hooks/use-billing"
import type { CreateCheckoutSessionInput } from "../schema"

interface CheckoutEmbedProps {
  lookupKey: string
  initialAmount?: number
  onSuccess?: () => void
}

const CURRENCIES = [
  { code: "BRL", label: "Reais (R$)" },
  { code: "USD", label: "US Dollar ($)" },
  { code: "EUR", label: "Euro (€)" },
]

/**
 * CheckoutEmbed Component
 * Renders Stripe Embedded Checkout with currency selector dropdown
 *
 * Flow:
 * 1. Currency selector dropdown (above) allows user to preview price in different currencies
 * 2. On currency change: dismiss old checkout, re-create session with new currency
 * 3. EmbeddedCheckout (below) renders payment form
 *
 * Notes on Stripe Tax + Brazil:
 * - Stripe Tax must be enabled in Dashboard
 * - Add Brazil CNPJ registration in Stripe Tax settings
 * - Set tax_code: 'txcd_10000000' on SaaS Products
 * - Stripe auto-detects Brazil IPs and applies CBS 0.9% + IBS 0.1%
 * - amount_tax in webhook reflects the split-payment withheld amount
 * - net_amount_confirmed gates org activation (Split Payment law 214/2025)
 */
export function CheckoutEmbed({ lookupKey, onSuccess }: CheckoutEmbedProps) {
  const [stripePromise, setStripePromise] = useState<ReturnType<
    typeof loadStripeClient
  > | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [selectedCurrency, setSelectedCurrency] = useState<string>("BRL")
  const [isLoading, setIsLoading] = useState(true)

  const createCheckoutMutation = useCreateCheckoutSession()
  const mutateAsyncRef = useRef(createCheckoutMutation.mutateAsync)

  useEffect(() => {
    mutateAsyncRef.current = createCheckoutMutation.mutateAsync
  }, [createCheckoutMutation.mutateAsync])

  // Load Stripe on mount
  useEffect(() => {
    loadStripeClient().then((stripe) => {
      setStripePromise(Promise.resolve(stripe))
    })
  }, [])

  // Initialize checkout session on mount / when currency changes
  useEffect(() => {
    let cancelled = false

    const initializeCheckout = async () => {
      if (!cancelled) {
        setIsLoading(true)
      }

      try {
        const secretResult = await mutateAsyncRef.current({
          lookupKey,
          currency: selectedCurrency.toLowerCase(),
        } as CreateCheckoutSessionInput)

        if (!cancelled && secretResult) {
          setClientSecret(secretResult)
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to create checkout session:", error)
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    setClientSecret(null)
    initializeCheckout()

    return () => {
      cancelled = true
    }
  }, [lookupKey, selectedCurrency])

  return (
    <div className="w-full space-y-6">
      {/* Currency Selector Dropdown */}
      <div className="rounded-lg border border-border bg-card p-4">
        <label
          htmlFor="currency-select"
          className="mb-3 block text-sm font-medium text-foreground"
        >
          Currency
        </label>
        <select
          id="currency-select"
          value={selectedCurrency}
          onChange={(e) => setSelectedCurrency(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          {CURRENCIES.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {currency.label}
            </option>
          ))}
        </select>
      </div>

      {/* Loading skeleton or embedded checkout form */}
      {isLoading ? (
        <div className="space-y-3 rounded-lg border border-border bg-card p-6">
          <div className="h-8 w-full animate-pulse rounded bg-muted" />
          <div className="h-10 w-full animate-pulse rounded bg-muted" />
          <div className="h-10 w-full animate-pulse rounded bg-muted" />
        </div>
      ) : (
        <div
          id="checkout-form"
          className="rounded-lg border border-border bg-card p-6"
        >
          {stripePromise && clientSecret ? (
            <EmbeddedCheckoutProvider
              stripe={stripePromise}
              options={{
                clientSecret,
                onComplete: () => {
                  onSuccess?.()
                },
              }}
            >
              <EmbeddedCheckout className="w-full" />
            </EmbeddedCheckoutProvider>
          ) : (
            <div className="text-center text-muted-foreground">
              Failed to load checkout form. Please refresh and try again.
            </div>
          )}
        </div>
      )}

      {/* Info: Stripe Tax + Brazil Legal Info */}
      <div className="rounded-lg border border-border/50 bg-muted/30 p-4 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">
          💰 Transparent Pricing & Brazilian Tax
        </p>
        <ul className="mt-2 space-y-1">
          <li>
            • Prices shown include all applicable taxes (CBS 0.9% + IBS 0.1% for
            Brazil)
          </li>
          <li>
            • Currency changes are reflected in real-time via the currency
            selector
          </li>
          <li>• Your subscription activates only after payment confirmation</li>
        </ul>
      </div>
    </div>
  )
}
