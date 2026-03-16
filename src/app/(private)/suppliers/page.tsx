import { unstable_cache } from "next/cache"
import Link from "next/link"
import { redirect } from "next/navigation"
import { createSupabaseAdminClient } from "@/lib/supabase/admin"
import type { Database } from "@/lib/supabase/database.types"
import { resolveRequestOrganization } from "@/lib/supabase/server"

type ShopifyConnectionRow =
  Database["public"]["Tables"]["shopify_connections"]["Row"]
type InventorySettingRow =
  Database["public"]["Tables"]["inventory_sku_settings"]["Row"]
type PurchaseOrderRow =
  Database["public"]["Tables"]["inventory_purchase_orders"]["Row"]

interface SupplierViewModel {
  id: string
  supplierName: string
  leadTimeDays: number
  deliveryPerformance: number
  externalApiUrl: string
  connectedAt: string
}

async function getSuppliers(orgId: string): Promise<SupplierViewModel[]> {
  const supabase = createSupabaseAdminClient()

  const [connectionsResult, settingsResult, poResult] = await Promise.all([
    supabase
      .from("shopify_connections")
      .select("id,shop_domain,created_at")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false }),
    supabase
      .from("inventory_sku_settings")
      .select("supplier_lead_time_days")
      .eq("organization_id", orgId),
    supabase
      .from("inventory_purchase_orders")
      .select("status")
      .eq("organization_id", orgId),
  ])

  if (connectionsResult.error) throw connectionsResult.error
  if (settingsResult.error) throw settingsResult.error
  if (poResult.error) throw poResult.error

  const connections = connectionsResult.data as Pick<
    ShopifyConnectionRow,
    "id" | "shop_domain" | "created_at"
  >[]

  const settings = settingsResult.data as Pick<
    InventorySettingRow,
    "supplier_lead_time_days"
  >[]

  const purchaseOrders = poResult.data as Pick<PurchaseOrderRow, "status">[]

  const avgLeadTime =
    settings.length > 0
      ? Math.round(
          settings.reduce(
            (sum, item) => sum + item.supplier_lead_time_days,
            0,
          ) / settings.length,
        )
      : 7

  const submittedCount = purchaseOrders.filter(
    (item) => item.status === "submitted",
  ).length

  const deliveryPerformance =
    purchaseOrders.length > 0
      ? Math.round((submittedCount / purchaseOrders.length) * 100)
      : 100

  return connections.map((connection) => ({
    id: connection.id,
    supplierName: connection.shop_domain,
    leadTimeDays: avgLeadTime,
    deliveryPerformance,
    externalApiUrl: `https://${connection.shop_domain}/admin/api/2026-01/graphql.json`,
    connectedAt: connection.created_at,
  }))
}

const getSuppliersCached = unstable_cache(
  async (orgId: string) => getSuppliers(orgId),
  ["suppliers"],
  { revalidate: 120, tags: ["suppliers"] },
)

export default async function SuppliersPage() {
  const organization = await resolveRequestOrganization()

  if (!organization.orgId) {
    redirect("/sign-in")
  }

  const suppliers = await getSuppliersCached(organization.orgId)

  return (
    <div className="container mx-auto space-y-6">
      <section className="rounded-xl border border-border bg-card p-5">
        <h1 className="text-3xl font-semibold text-card-foreground">
          Suppliers
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gestao de fornecedores com foco em lead time, performance e
          integracoes externas.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {suppliers.map((supplier) => (
          <article
            key={supplier.id}
            className="rounded-xl border border-border bg-card p-5"
          >
            <h2 className="text-lg font-semibold text-card-foreground">
              {supplier.supplierName}
            </h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Lead Time</dt>
                <dd className="font-medium text-foreground">
                  {supplier.leadTimeDays} dias
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">
                  Performance de Entrega
                </dt>
                <dd className="font-medium text-foreground">
                  {supplier.deliveryPerformance}%
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Integracao API</dt>
                <dd>
                  <Link
                    href={supplier.externalApiUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    endpoint
                  </Link>
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">
              Conectado em{" "}
              {new Date(supplier.connectedAt).toLocaleDateString("pt-BR")}
            </p>
          </article>
        ))}

        {suppliers.length === 0 ? (
          <article className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground md:col-span-2 xl:col-span-3">
            Nenhum fornecedor conectado ainda. Conecte uma loja Shopify para
            iniciar.
          </article>
        ) : null}
      </section>
    </div>
  )
}
