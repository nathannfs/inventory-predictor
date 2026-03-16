"use client"

import { loadStripe, type Stripe as StripeType } from "@stripe/stripe-js"

let stripePromise: Promise<StripeType | null> | null = null

/**
 * Load or get a cached Stripe browser client.
 * Memoized to avoid multiple API calls.
 */
export function loadStripeClient(): Promise<StripeType | null> {
  if (!stripePromise) {
    const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    if (!publishableKey) {
      console.error("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set")
      return Promise.resolve(null)
    }

    stripePromise = loadStripe(publishableKey)
  }

  return stripePromise
}
