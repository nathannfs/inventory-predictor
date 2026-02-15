"use client"

import { Plus } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ProductCard } from "@/features/products/components/product-card"
import { ProductDialog } from "@/features/products/components/product-dialog"
import { ProductTable } from "@/features/products/components/product-table"
import { useProducts } from "@/features/products/hooks/use-products"
import type { Product } from "@/features/products/types"

export default function ProductsPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")

  const { products, isLoading, deleteProduct } = useProducts()

  const handleEdit = (product: Product) => {
    setSelectedProduct(product)
    setDialogOpen(true)
  }

  const handleCreate = () => {
    setSelectedProduct(null)
    setDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setDialogOpen(false)
    setSelectedProduct(null)
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-6 py-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold text-foreground">Produtos</h1>
          <p className="text-muted-foreground">
            Exemplo de feature completa seguindo os padrões do projeto
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setViewMode(viewMode === "grid" ? "table" : "grid")}
          >
            {viewMode === "grid" ? "Tabela" : "Grade"}
          </Button>
          <Button type="button" size="sm" onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Produto
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center rounded-2xl border border-border bg-card p-12">
          <p className="text-sm text-muted-foreground">Carregando...</p>
        </div>
      )}

      {/* Content */}
      {!isLoading &&
        (viewMode === "grid" ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-border bg-card p-12 text-center">
                <p className="text-sm text-muted-foreground">
                  Nenhum produto cadastrado ainda. Clique em "Novo Produto" para
                  começar.
                </p>
              </div>
            ) : (
              products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onEdit={handleEdit}
                  onDelete={deleteProduct}
                />
              ))
            )}
          </div>
        ) : (
          <ProductTable
            products={products}
            onEdit={handleEdit}
            onDelete={deleteProduct}
          />
        ))}

      {/* Dialog */}
      <ProductDialog
        open={dialogOpen}
        onOpenChange={handleCloseDialog}
        product={selectedProduct}
      />

      {/* Info Box */}
      <div className="mt-8 rounded-2xl border border-border bg-muted/40 p-6">
        <h2 className="text-lg font-semibold text-foreground mb-3">
          Sobre esta feature
        </h2>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            <strong className="text-foreground">Schema:</strong>{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
              src/features/products/schema.ts
            </code>
            - Validação com Zod
          </p>
          <p>
            <strong className="text-foreground">Types:</strong>{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
              src/features/products/types/index.ts
            </code>
            - Tipos estendendo Supabase
          </p>
          <p>
            <strong className="text-foreground">Actions:</strong>{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
              src/features/products/actions.ts
            </code>
            - Server Actions para mutações
          </p>
          <p>
            <strong className="text-foreground">Hook:</strong>{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
              src/features/products/hooks/use-products.ts
            </code>
            - React Query + Optimistic Updates
          </p>
          <p>
            <strong className="text-foreground">Components:</strong>{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
              src/features/products/components/
            </code>
            - Dialog, Card e Table
          </p>
        </div>
      </div>
    </main>
  )
}
