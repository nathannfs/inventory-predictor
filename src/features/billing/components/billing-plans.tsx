"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { CheckoutEmbed } from "@/features/billing/components/checkout-embed"

interface BillingPlanOption {
  lookupKey: string
  name: string
  description?: string
  monthlyPrice?: number
  annualPrice?: number
  features?: string[]
}

interface BillingPlansProps {
  onSuccess?: () => void
}

const PLANS: BillingPlanOption[] = [
  {
    lookupKey: "pro_mensal",
    name: "Pro Monthly",
    description: "Best for growing teams",
    monthlyPrice: 29,
    features: [
      "Up to 10 projects",
      "Advanced analytics",
      "Priority support",
      "Custom integrations",
    ],
  },
  {
    lookupKey: "pro_anual",
    name: "Pro Annual",
    description: "Save 20% with annual billing",
    annualPrice: 290,
    features: [
      "Up to 10 projects",
      "Advanced analytics",
      "Priority support",
      "Custom integrations",
    ],
  },
]

/**
 * BillingPlans Component
 * Shows available subscription plans and renders CheckoutEmbed for selected plan
 */
export function BillingPlans({ onSuccess }: BillingPlansProps) {
  const [selectedPlan, setSelectedPlan] = useState<BillingPlanOption | null>(
    null,
  )

  if (selectedPlan) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setSelectedPlan(null)}>
            ← Back to Plans
          </Button>
          <h2 className="text-xl font-semibold">{selectedPlan.name}</h2>
        </div>
        <CheckoutEmbed
          lookupKey={selectedPlan.lookupKey}
          onSuccess={() => {
            onSuccess?.()
            setSelectedPlan(null)
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Choose Your Plan</h2>
        <p className="mt-1 text-muted-foreground">
          Select a subscription plan to unlock premium features
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {PLANS.map((plan) => (
          <div
            key={plan.lookupKey}
            className="rounded-lg border border-border bg-card p-6 transition-all hover:shadow-md"
          >
            <h3 className="text-lg font-semibold text-foreground">
              {plan.name}
            </h3>
            {plan.description && (
              <p className="mt-1 text-sm text-muted-foreground">
                {plan.description}
              </p>
            )}

            <div className="mt-4 space-y-1">
              {plan.monthlyPrice && (
                <div className="text-3xl font-bold text-foreground">
                  R${(plan.monthlyPrice / 100).toFixed(2)}
                  <span className="text-base font-normal text-muted-foreground">
                    {" "}
                    /month
                  </span>
                </div>
              )}
              {plan.annualPrice && (
                <div className="text-3xl font-bold text-foreground">
                  R${(plan.annualPrice / 100).toFixed(2)}
                  <span className="text-base font-normal text-muted-foreground">
                    {" "}
                    /year
                  </span>
                </div>
              )}
            </div>

            {plan.features && (
              <ul className="mt-5 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm">
                    <span className="text-primary">✓</span>
                    <span className="text-foreground">{feature}</span>
                  </li>
                ))}
              </ul>
            )}

            <Button
              onClick={() => setSelectedPlan(plan)}
              className="mt-6 w-full"
            >
              Select Plan
            </Button>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border/50 bg-muted/30 p-4 text-sm">
        <p className="font-medium text-foreground">Need help choosing?</p>
        <p className="mt-1 text-muted-foreground">
          All plans include a 14-day free trial. No credit card required to get
          started.
        </p>
      </div>
    </div>
  )
}
