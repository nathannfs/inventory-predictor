"use client"

import { Loader2 } from "lucide-react"
import Link from "next/link"
import { parseAsBoolean, parseAsString, useQueryState } from "nuqs"
import { useCallback, useEffect, useMemo, useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  calculateReorderPointsAction,
  generatePurchaseOrderDraftAction,
  getShopifyConnectionsAction,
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
  const [connections, setConnections] = useState<
    { id: string; shopDomain: string; connectedAt: string }[]
  >([])
  const [isFirstLoad, setIsFirstLoad] = useState(true)
  const [skuSearch, setSkuSearch] = useQueryState(
    "q",
    parseAsString.withDefault(""),
  )
  const [onlyAtRisk, setOnlyAtRisk] = useQueryState(
    "risk",
    parseAsBoolean.withDefault(false),
  )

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
      setIsFirstLoad(false)
    })
  }, [onlyAtRisk, skuSearch, toast])

  useEffect(() => {
    loadRecommendations()
  }, [loadRecommendations])

  useEffect(() => {
    getShopifyConnectionsAction().then((response) => {
      if (response.success) setConnections(response.data)
    })
  }, [])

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
          {connections.length > 0 ? (
            <div className="mt-2 space-y-1">
              {connections.map((c) => (
                <p
                  key={c.id}
                  className="truncate text-xs font-medium text-card-foreground"
                  title={c.shopDomain}
                >
                  {c.shopDomain}
                </p>
              ))}
              <Button asChild size="sm" variant="outline" className="mt-2">
                <Link href="/settings?connect=shopify">
                  + Conectar outra loja
                </Link>
              </Button>
            </div>
          ) : (
            <Button asChild size="sm" className="mt-3">
              <Link href="/settings?connect=shopify">Conectar Loja</Link>
            </Button>
          )}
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
          <Button
            variant="outline"
            onClick={loadRecommendations}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Atualizando...
              </>
            ) : (
              "Atualizar recomendações"
            )}
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        {isFirstLoad && isPending ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="mr-3 h-6 w-6 animate-spin" />
            <span className="text-sm">Calculando recomendações...</span>
          </div>
        ) : null}

        {!isFirstLoad
          ? recommendations.map((item) => (
              <article
                key={item.sku}
                className="rounded-xl border border-border bg-card p-4"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <h2 className="text-base font-semibold text-card-foreground">
                      {item.sku}
                    </h2>
                    {item.productTitle ? (
                      <p className="text-sm font-medium text-foreground/80">
                        {item.productTitle}
                      </p>
                    ) : null}
                    <p className="text-sm text-muted-foreground">
                      Estoque atual {item.currentStock} • ROP{" "}
                      {item.reorderPoint} • Velocidade {item.velocityDaily}/dia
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
                      disabled={isPending || item.recommendedOrderQty <= 0}
                    >
                      {isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        `Criar PO (${item.recommendedOrderQty})`
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleScheduleAdjustment(item)}
                      disabled={isPending || item.recommendedOrderQty <= 0}
                    >
                      {isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Agendar ajuste"
                      )}
                    </Button>
                  </div>
                </div>
              </article>
            ))
          : null}

        {!isFirstLoad && !isPending && recommendations.length === 0 ? (
          <article className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
            Nenhuma recomendação encontrada para os filtros atuais.
          </article>
        ) : null}
      </section>
    </div>
  )
}
