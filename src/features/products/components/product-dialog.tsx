"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  formatCurrencyInput,
  formatPhone,
  parseCurrencyInput,
} from "@/utils/formatters"
import { useProducts } from "../hooks/use-products"
import { type CreateProductInput, createProductSchema } from "../schema"
import type { Product } from "../types"

interface ProductDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product?: Product | null
}

export function ProductDialog({
  open,
  onOpenChange,
  product,
}: ProductDialogProps) {
  const { createProduct, updateProduct, isCreating, isUpdating } = useProducts()

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<CreateProductInput>({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      name: "",
      description: "",
      quantity: 0,
      price: 0,
      phone: "",
    },
  })

  // Reset form quando abrir/fechar ou mudar produto
  useEffect(() => {
    if (open && product) {
      reset({
        name: product.name,
        description: product.description,
        quantity: product.quantity,
        price: product.price,
        phone: product.phone,
      })
    } else if (open && !product) {
      reset({
        name: "",
        description: "",
        quantity: 0,
        price: 0,
        phone: "",
      })
    }
  }, [open, product, reset])

  const onSubmit = (data: CreateProductInput) => {
    if (product) {
      updateProduct({ id: product.id, ...data })
    } else {
      createProduct(data)
    }
    onOpenChange(false)
    reset()
  }

  const isSubmitting = isCreating || isUpdating

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {product ? "Editar Produto" : "Novo Produto"}
          </DialogTitle>
          <DialogDescription>
            {product
              ? "Atualize as informações do produto"
              : "Preencha os dados para criar um novo produto"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              {...register("name")}
              placeholder="Ex: Notebook Dell"
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Input
              id="description"
              {...register("description")}
              placeholder="Ex: Notebook para desenvolvimento"
            />
            {errors.description && (
              <p className="text-sm text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantidade</Label>
              <Input
                id="quantity"
                type="number"
                {...register("quantity")}
                placeholder="0"
              />
              {errors.quantity && (
                <p className="text-sm text-destructive">
                  {errors.quantity.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">Preço</Label>
              <Controller
                name="price"
                control={control}
                render={({ field }) => (
                  <Input
                    id="price"
                    value={formatCurrencyInput(field.value)}
                    onChange={(e) =>
                      field.onChange(parseCurrencyInput(e.target.value))
                    }
                    placeholder="R$ 0,00"
                  />
                )}
              />
              {errors.price && (
                <p className="text-sm text-destructive">
                  {errors.price.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Telefone</Label>
            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <Input
                  id="phone"
                  value={formatPhone(field.value)}
                  onChange={(e) => field.onChange(formatPhone(e.target.value))}
                  placeholder="(00) 00000-0000"
                />
              )}
            />
            {errors.phone && (
              <p className="text-sm text-destructive">{errors.phone.message}</p>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? "Salvando..." : product ? "Atualizar" : "Criar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
