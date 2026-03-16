import Stripe from "stripe"

let stripeInstance: Stripe | null = null

/**
 * Get or create a Stripe server instance.
 * Lazy-loaded singleton to avoid multiple instantiations.
 */
export function getStripe(): Stripe {
  if (!stripeInstance) {
    const secretKey = process.env.STRIPE_SECRET_KEY
    if (!secretKey) {
      throw new Error("STRIPE_SECRET_KEY environment variable is not set")
    }

    stripeInstance = new Stripe(secretKey, {
      typescript: true,
    })
  }

  return stripeInstance
}
