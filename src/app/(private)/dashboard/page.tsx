"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  calculateReorderPointsAction,
  generatePurchaseOrderDraftAction,
  scheduleStockAdjustmentAction,
} from "@/features/predictions/actions"
import type { ReorderPointRecommendation } from "@/features/predictions/types"
import { useToast } from "@/hooks/use-toast"

export default function DashboardPage() {
  const { toast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [recommendations, setRecommendations] = useState<
    ReorderPointRecommendation[]
  >([])
  const [skuSearch, setSkuSearch] = useState("")
  const [onlyAtRisk, setOnlyAtRisk] = useState(false)

  const loadRecommendations = useCallback(() => {
    startTransition(async () => {
      const response = await calculateReorderPointsAction({
        lookbackDays: 90,
        skuSearch: skuSearch || undefined,
        onlyAtRisk,
        limit: 50,
      })

      if (!response.success) {
        toast.error(response.error)
        return
      }

      setRecommendations(response.data)
    })
  }, [onlyAtRisk, skuSearch, toast])

  useEffect(() => {
    loadRecommendations()
  }, [loadRecommendations])

  const atRiskCount = useMemo(
    () => recommendations.filter((item) => item.isAtRisk).length,
    [recommendations],
  )

  const totalSuggestedOrder = useMemo(
    () =>
      recommendations.reduce((sum, item) => sum + item.recommendedOrderQty, 0),
    [recommendations],
  )

  function handleGeneratePurchaseOrder(item: ReorderPointRecommendation) {
    startTransition(async () => {
      const response = await generatePurchaseOrderDraftAction({
        sku: item.sku,
        suggestedQuantity: item.recommendedOrderQty,
      })

      if (!response.success) {
        toast.error(response.error)
        return
      }

      toast.success(`PO draft criado para ${item.sku}`)
    })
  }

  function handleScheduleAdjustment(item: ReorderPointRecommendation) {
    const nextDay = new Date(Date.now() + 24 * 60 * 60 * 1000)

    startTransition(async () => {
      const response = await scheduleStockAdjustmentAction({
        sku: item.sku,
        quantityDelta: item.recommendedOrderQty,
        scheduledFor: nextDay.toISOString(),
        reason: "Agentic recommendation from ROP dashboard",
        source: "agentic",
      })

      if (!response.success) {
        toast.error(response.error)
        return
      }

      toast.success(`Ajuste agendado para ${item.sku}`)
    })
  }

  return (
    <div className="container mx-auto space-y-6">
      <section className="rounded-xl border border-border bg-card p-5">
        <h1 className="text-3xl font-semibold text-card-foreground">
          Agentic Inventory Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Shopify realtime + motor ROP com recomendações acionáveis.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            SKUs analisados
          </p>
          <p className="mt-2 text-2xl font-semibold text-card-foreground">
            {recommendations.length}
          </p>
        </article>
        <article className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Em risco
          </p>
          <p className="mt-2 text-2xl font-semibold text-destructive">
            {atRiskCount}
          </p>
        </article>
        <article className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Ordem sugerida total
          </p>
          <p className="mt-2 text-2xl font-semibold text-card-foreground">
            {totalSuggestedOrder}
          </p>
        </article>
        <article className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Integração Shopify
          </p>
          <Button asChild size="sm" className="mt-3">
            <Link href="/settings?connect=shopify">Conectar Loja</Link>
          </Button>
        </article>
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <Input
            value={skuSearch}
            onChange={(event) => setSkuSearch(event.target.value)}
            placeholder="Buscar SKU"
            className="md:max-w-xs"
          />
          <Button
            variant={onlyAtRisk ? "primary" : "outline"}
            onClick={() => setOnlyAtRisk((current) => !current)}
          >
            {onlyAtRisk ? "Somente em risco" : "Todos os SKUs"}
          </Button>
          <Button variant="outline" onClick={loadRecommendations}>
            Atualizar recomendações
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        {recommendations.map((item) => (
          <article
            key={item.sku}
            className="rounded-xl border border-border bg-card p-4"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-card-foreground">
                  {item.sku}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Estoque atual {item.currentStock} • ROP {item.reorderPoint} •
                  Velocidade {item.velocityDaily}/dia
                </p>
                <p className="text-sm text-muted-foreground">
                  Lead time {item.supplierLeadTimeDays}d • Safety stock{" "}
                  {item.safetyStock}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={
                    item.isAtRisk
                      ? "rounded-md border border-destructive/50 bg-destructive/10 px-2 py-1 text-xs font-medium text-destructive"
                      : "rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"
                  }
                >
                  {item.isAtRisk ? "At risk" : "Stable"}
                </span>

                <Button
                  size="sm"
                  onClick={() => handleGeneratePurchaseOrder(item)}
                  disabled={isPending}
                >
                  Criar PO ({item.recommendedOrderQty})
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleScheduleAdjustment(item)}
                  disabled={isPending}
                >
                  Agendar ajuste
                </Button>
              </div>
            </div>
          </article>
        ))}

        {!isPending && recommendations.length === 0 ? (
          <article className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
            Nenhuma recomendação encontrada para os filtros atuais.
          </article>
        ) : null}
      </section>
    </div>
  )
}
