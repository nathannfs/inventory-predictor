"use client"

import { Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatCurrency, formatPhone } from "@/utils/formatters"
import type { Product } from "../types"

interface ProductCardProps {
  product: Product
  onEdit: (product: Product) => void
  onDelete: (id: string) => void
}

export function ProductCard({ product, onEdit, onDelete }: ProductCardProps) {
  return (
    <article className="rounded-2xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-3">
          <div>
            <h3 className="text-lg font-semibold text-foreground">
              {product.name}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {product.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex flex-col">
              <span className="text-muted-foreground">Quantidade</span>
              <span className="font-medium text-foreground">
                {product.quantity}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-muted-foreground">Preço</span>
              <span className="font-semibold text-primary">
                {formatCurrency(product.price)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-muted-foreground">Telefone</span>
              <span className="font-medium text-foreground">
                {formatPhone(product.phone)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => onEdit(product)}
            aria-label="Editar produto"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => onDelete(product.id)}
            aria-label="Deletar produto"
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>
    </article>
  )
}
