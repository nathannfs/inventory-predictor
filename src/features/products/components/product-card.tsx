"use client"

import { Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatCurrency, formatPhone } from "@/utils/formatters"
import type { Product } from "../types"

interface ProductCardProps {
  product: Product
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
}

export function ProductCard({ product, onEdit, onDelete }: ProductCardProps) {
  return (
    <article className="rounded-md border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-card-foreground">
          {product.name}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
          {product.description}
        </p>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Quantidade:</span>
          <span className="font-medium text-foreground">
            {product.quantity}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Preço:</span>
          <span className="font-semibold text-primary">
            {formatCurrency(product.price)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Telefone:</span>
          <span className="font-medium text-foreground">
            {formatPhone(product.phone)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onEdit(product)}
          className="flex-1"
          aria-label={`Editar ${product.name}`}
        >
          <Edit className="h-4 w-4" />
          Editar
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => onDelete(product)}
          aria-label={`Deletar ${product.name}`}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </article>
  )
}
