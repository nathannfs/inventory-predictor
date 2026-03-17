import { unstable_cache } from "next/cache"
import { redirect } from "next/navigation"
import { createSupabaseAdminClient } from "@/lib/supabase/admin"
import type { Database } from "@/lib/supabase/database.types"
import { resolveRequestOrganization } from "@/lib/supabase/server"

type InventoryLedgerRow =
  Database["public"]["Tables"]["inventory_ledger"]["Row"]
type InventorySettingRow =
  Database["public"]["Tables"]["inventory_sku_settings"]["Row"]
type SalesDailyRow =
  Database["public"]["Tables"]["inventory_sales_daily"]["Row"]
type ScheduledAdjustmentRow =
  Database["public"]["Tables"]["inventory_scheduled_adjustments"]["Row"]
type PurchaseOrderRow =
  Database["public"]["Tables"]["inventory_purchase_orders"]["Row"]

interface InventoryRowViewModel {
  sku: string
  productTitle: string | null
  currentLevel: number
  committed: number
  inbound: number
  status: "Disponivel" | "Comprometido" | "A caminho"
  estimatedReorderPoint: number
}

async function getInventoryRows(
  orgId: string,
): Promise<{ rows: InventoryRowViewModel[]; generatedAt: string }> {
  const supabase = createSupabaseAdminClient()

  const salesCutoff = new Date()
  salesCutoff.setHours(0, 0, 0, 0)
  salesCutoff.setDate(salesCutoff.getDate() - 29)

  const [
    ledgerResult,
    settingsResult,
    salesResult,
    adjustmentsResult,
    poResult,
  ] = await Promise.all([
    supabase
      .from("inventory_ledger")
      .select("sku,available,product_title")
      .eq("organization_id", orgId),
    supabase
      .from("inventory_sku_settings")
      .select("sku,supplier_lead_time_days,safety_stock")
      .eq("organization_id", orgId),
    supabase
      .from("inventory_sales_daily")
      .select("sku,sales_date,quantity_sold")
      .eq("organization_id", orgId)
      .gte("sales_date", salesCutoff.toISOString().slice(0, 10)),
    supabase
      .from("inventory_scheduled_adjustments")
      .select("sku,quantity_delta,status")
      .eq("organization_id", orgId)
      .eq("status", "pending"),
    supabase
      .from("inventory_purchase_orders")
      .select("sku,suggested_quantity,status")
      .eq("organization_id", orgId)
      .in("status", ["draft", "submitted"]),
  ])

  if (ledgerResult.error) throw ledgerResult.error
  if (settingsResult.error) throw settingsResult.error
  if (salesResult.error) throw salesResult.error
  if (adjustmentsResult.error) throw adjustmentsResult.error
  if (poResult.error) throw poResult.error

  const ledgerRows = ledgerResult.data as Pick<
    InventoryLedgerRow,
    "sku" | "available" | "product_title"
  >[]
  const settingRows = settingsResult.data as Pick<
    InventorySettingRow,
    "sku" | "supplier_lead_time_days" | "safety_stock"
  >[]
  const salesRows = salesResult.data as Pick<
    SalesDailyRow,
    "sku" | "quantity_sold" | "sales_date"
  >[]
  const adjustmentRows = adjustmentsResult.data as Pick<
    ScheduledAdjustmentRow,
    "sku" | "quantity_delta" | "status"
  >[]
  const purchaseOrderRows = poResult.data as Pick<
    PurchaseOrderRow,
    "sku" | "suggested_quantity" | "status"
  >[]

  const currentBySku = new Map<string, number>()
  const productTitleBySku = new Map<string, string | null>()
  for (const row of ledgerRows) {
    currentBySku.set(row.sku, (currentBySku.get(row.sku) || 0) + row.available)
    if (row.product_title && !productTitleBySku.get(row.sku)) {
      productTitleBySku.set(row.sku, row.product_title)
    }
  }

  const committedBySku = new Map<string, number>()
  const inboundBySku = new Map<string, number>()

  for (const row of adjustmentRows) {
    if (row.quantity_delta < 0) {
      committedBySku.set(
        row.sku,
        (committedBySku.get(row.sku) || 0) + Math.abs(row.quantity_delta),
      )
    } else {
      inboundBySku.set(
        row.sku,
        (inboundBySku.get(row.sku) || 0) + row.quantity_delta,
      )
    }
  }

  for (const row of purchaseOrderRows) {
    inboundBySku.set(
      row.sku,
      (inboundBySku.get(row.sku) || 0) + row.suggested_quantity,
    )
  }

  const salesSumBySku = new Map<string, number>()
  for (const row of salesRows) {
    salesSumBySku.set(
      row.sku,
      (salesSumBySku.get(row.sku) || 0) + row.quantity_sold,
    )
  }

  const settingsBySku = new Map<
    string,
    Pick<InventorySettingRow, "supplier_lead_time_days" | "safety_stock">
  >()
  for (const row of settingRows) {
    settingsBySku.set(row.sku, {
      supplier_lead_time_days: row.supplier_lead_time_days,
      safety_stock: row.safety_stock,
    })
  }

  const allSkus = new Set<string>([
    ...Array.from(currentBySku.keys()),
    ...Array.from(settingsBySku.keys()),
    ...Array.from(salesSumBySku.keys()),
    ...Array.from(inboundBySku.keys()),
    ...Array.from(committedBySku.keys()),
  ])

  const rows: InventoryRowViewModel[] = Array.from(allSkus)
    .sort((left, right) => left.localeCompare(right))
    .map((sku) => {
      const currentLevel = currentBySku.get(sku) || 0
      const committed = committedBySku.get(sku) || 0
      const inbound = inboundBySku.get(sku) || 0
      const setting = settingsBySku.get(sku)
      const avgDailySales = (salesSumBySku.get(sku) || 0) / 30
      const leadTime = Math.max(0, setting?.supplier_lead_time_days || 0)
      const safetyStock = Math.max(0, setting?.safety_stock || 0)
      const estimatedReorderPoint = Math.ceil(
        avgDailySales * leadTime + safetyStock,
      )

      let status: InventoryRowViewModel["status"] = "Disponivel"
      if (inbound > 0 && currentLevel <= estimatedReorderPoint) {
        status = "A caminho"
      } else if (
        currentLevel <= committed ||
        currentLevel <= estimatedReorderPoint
      ) {
        status = "Comprometido"
      }

      return {
        sku,
        productTitle: productTitleBySku.get(sku) || null,
        currentLevel,
        committed,
        inbound,
        status,
        estimatedReorderPoint,
      }
    })

  return {
    rows,
    generatedAt: new Date().toISOString(),
  }
}

const getInventoryRowsCached = unstable_cache(
  async (orgId: string) => getInventoryRows(orgId),
  ["inventory-rows"],
  { revalidate: 90, tags: ["inventory"] },
)

export default async function InventoryPage() {
  const organization = await resolveRequestOrganization()

  if (!organization.orgId) {
    redirect("/sign-in")
  }

  const data = await getInventoryRowsCached(organization.orgId)

  return (
    <div className="container mx-auto space-y-6">
      <section className="rounded-xl border border-border bg-card p-5">
        <h1 className="text-3xl font-semibold text-card-foreground">
          Inventory
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Visao operacional global por SKU com estimativa de reabastecimento.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          Snapshot em cache gerado em{" "}
          {new Date(data.generatedAt).toLocaleString("pt-BR")}
        </p>
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-foreground">
                  Produto / SKU
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground">
                  Nivel Atual
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground">
                  Status
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground">
                  Comprometido
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground">
                  A caminho
                </th>
                <th className="px-4 py-3 text-left font-medium text-foreground">
                  Ponto de Reabastecimento Estimado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {data.rows.map((row) => (
                <tr key={row.sku}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{row.sku}</p>
                    {row.productTitle ? (
                      <p className="text-xs text-muted-foreground">
                        {row.productTitle}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.currentLevel}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        row.status === "Comprometido"
                          ? "rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs font-medium text-destructive"
                          : row.status === "A caminho"
                            ? "rounded-md border border-primary/40 bg-primary/10 px-2 py-1 text-xs font-medium text-primary"
                            : "rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"
                      }
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.committed}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.inbound}
                  </td>
                  <td className="px-4 py-3 text-foreground">
                    {row.estimatedReorderPoint}
                  </td>
                </tr>
              ))}
              {data.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-muted-foreground"
                  >
                    Nenhum SKU encontrado para a organizacao atual.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
