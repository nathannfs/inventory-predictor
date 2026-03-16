"use client"

import { useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useOrganization } from "@/hooks/use-organization"

function normalizeShopDomain(value: string) {
  const cleaned = value.trim().toLowerCase()
  if (!cleaned) return ""

  if (cleaned.endsWith(".myshopify.com")) {
    return cleaned
  }

  return `${cleaned}.myshopify.com`
}

export default function SettingsPage() {
  const searchParams = useSearchParams()
  const { orgId } = useOrganization()
  const [shopDomain, setShopDomain] = useState("")

  const isShopifyShortcut = searchParams.get("connect") === "shopify"
  const normalizedShop = useMemo(
    () => normalizeShopDomain(shopDomain),
    [shopDomain],
  )

  const oauthUrl = useMemo(() => {
    if (!normalizedShop) {
      return "#"
    }

    const params = new URLSearchParams({
      shop: normalizedShop,
    })

    if (orgId) {
      params.set("orgId", orgId)
    }

    return `/api/shopify/oauth/start?${params.toString()}`
  }, [normalizedShop, orgId])

  return (
    <div className="container mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold text-foreground">
          Configurações
        </h1>
        <p className="text-muted-foreground">
          Ajuste as preferências da conta e conecte integrações.
        </p>
      </div>

      <section className="rounded-md border border-border bg-card p-6">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-card-foreground">
            Conectar Shopify
          </h2>
          <p className="text-sm text-muted-foreground">
            Informe o domínio da sua loja para iniciar o OAuth.
          </p>
          {isShopifyShortcut ? (
            <p className="text-xs text-primary">
              Você veio do atalho de integração do dashboard.
            </p>
          ) : null}
        </div>

        <div className="mt-5 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="shop-domain">Loja Shopify</Label>
            <Input
              id="shop-domain"
              value={shopDomain}
              onChange={(event) => setShopDomain(event.target.value)}
              placeholder="minha-loja ou minha-loja.myshopify.com"
            />
            <p className="text-xs text-muted-foreground">
              Domínio enviado: {normalizedShop || "-"}
            </p>
          </div>

          <Button asChild disabled={!normalizedShop}>
            <a href={oauthUrl}>Continuar com Shopify</a>
          </Button>
        </div>
      </section>
    </div>
  )
}
