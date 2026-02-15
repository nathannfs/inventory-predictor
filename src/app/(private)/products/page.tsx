/**
 * Página de Produtos - Exemplo Completo de CRUD
 *
 * Esta página demonstra a implementação completa da arquitetura de features:
 * ✅ Schema com Zod para validação
 * ✅ Types TypeScript
 * ✅ Server Actions (mockadas)
 * ✅ React Query com Optimistic Updates
 * ✅ React Hook Form + zodResolver
 * ✅ Componentes customizados (Dialog, Card, Table)
 * ✅ Formatters (moeda e telefone)
 * ✅ Tokens semânticos do design system
 * ✅ Acessibilidade (aria-label, roles)
 * ✅ Responsividade (grid adaptável)
 *
 * NOTA: Esta é uma implementação com dados mockados para fins demonstrativos.
 * Em produção, os Server Actions se conectariam ao Supabase.
 */

"use client"

import { Info, LayoutGrid, Plus, Table as TableIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ProductCard } from "@/features/products/components/product-card"
import { ProductDeleteDialog } from "@/features/products/components/product-delete-dialog"
import { ProductDialog } from "@/features/products/components/product-dialog"
import { ProductTable } from "@/features/products/components/product-table"
import { useProducts } from "@/features/products/hooks/use-products"
import type { CreateProductInput } from "@/features/products/schema"
import type { Product } from "@/features/products/types"

export default function ProductsPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [productToDelete, setProductToDelete] = useState<Product | null>(null)

  const {
    products,
    isLoading,
    createProduct,
    updateProduct,
    deleteProduct,
    isCreating,
    isUpdating,
    isDeleting,
  } = useProducts()

  const handleCreate = () => {
    setSelectedProduct(null)
    setDialogOpen(true)
  }

  const handleEdit = (product: Product) => {
    setSelectedProduct(product)
    setDialogOpen(true)
  }

  const handleSubmit = (data: CreateProductInput) => {
    if (selectedProduct) {
      updateProduct({ ...data, id: selectedProduct.id })
    } else {
      createProduct(data)
    }
  }

  const handleDeleteRequest = (product: Product) => {
    setProductToDelete(product)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = () => {
    if (productToDelete) {
      deleteProduct(productToDelete.id)
      setDeleteDialogOpen(false)
      setProductToDelete(null)
    }
  }

  const handleDeleteOpenChange = (open: boolean) => {
    setDeleteDialogOpen(open)
    if (!open) {
      setProductToDelete(null)
    }
  }

  return (
    <div className="container mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-foreground">Produtos</h1>
          <p className="text-muted-foreground">
            Gerencie o catálogo de produtos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === "grid" ? "primary" : "outline"}
            size="sm"
            onClick={() => setViewMode("grid")}
            aria-label="Visualização em grade"
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "table" ? "primary" : "outline"}
            size="sm"
            onClick={() => setViewMode("table")}
            aria-label="Visualização em tabela"
          >
            <TableIcon className="h-4 w-4" />
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4" />
            Novo Produto
          </Button>
        </div>
      </div>

      {/* Info Box */}
      <div className="rounded-md border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
        <div className="flex gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
          <div className="space-y-1 text-sm">
            <p className="font-medium text-blue-900 dark:text-blue-100">
              Implementação Completa de CRUD
            </p>
            <p className="text-blue-800 dark:text-blue-200">
              Esta página demonstra todos os padrões do projeto: validação com
              Zod, React Query com optimistic updates, react-hook-form,
              formatters, e componentes acessíveis. Os dados são mockados para
              demonstração.
            </p>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="rounded-md border border-border bg-card p-12 text-center">
          <p className="text-muted-foreground">Carregando produtos...</p>
        </div>
      )}

      {/* Content */}
      {!isLoading &&
        products &&
        (viewMode === "grid" ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onEdit={handleEdit}
                onDelete={handleDeleteRequest}
              />
            ))}
          </div>
        ) : (
          <ProductTable
            products={products}
            onEdit={handleEdit}
            onDelete={handleDeleteRequest}
          />
        ))}

      {/* Dialog */}
      <ProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        product={selectedProduct}
        isSubmitting={isCreating || isUpdating}
      />

      <ProductDeleteDialog
        open={deleteDialogOpen}
        onOpenChange={handleDeleteOpenChange}
        productName={productToDelete?.name}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />

      {/* Architecture Reference */}
      <div className="rounded-md border border-border bg-card p-6">
        <h2 className="mb-3 text-lg font-semibold text-card-foreground">
          📁 Arquitetura desta Feature
        </h2>
        <div className="space-y-2 font-mono text-sm text-muted-foreground">
          <div>src/features/products/</div>
          <div className="ml-4">
            ├── <span className="text-foreground">schema.ts</span> - Validação
            Zod
          </div>
          <div className="ml-4">
            ├── <span className="text-foreground">types/index.ts</span> - Types
            TypeScript
          </div>
          <div className="ml-4">
            ├── <span className="text-foreground">actions.ts</span> - Server
            Actions
          </div>
          <div className="ml-4">
            ├── <span className="text-foreground">hooks/use-products.ts</span> -
            React Query
          </div>
          <div className="ml-4">
            └── <span className="text-foreground">components/</span>
          </div>
          <div className="ml-8">├── product-dialog.tsx</div>
          <div className="ml-8">├── product-card.tsx</div>
          <div className="ml-8">└── product-table.tsx</div>
        </div>
      </div>
    </div>
  )
}
