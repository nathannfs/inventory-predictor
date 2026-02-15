"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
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
import { use[Entity] } from "../hooks/use-[entity]"
import { create[Entity]Schema, type Create[Entity]Input } from "../schema"
import type { [Entity] } from "../types"

interface [Entity]DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  [entity]?: [Entity] | null
}

export function [Entity]Dialog({
  open,
  onOpenChange,
  [entity],
}: [Entity]DialogProps) {
  const { create[Entity], update[Entity], isCreating, isUpdating } = use[Entity]()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Create[Entity]Input>({
    resolver: zodResolver(create[Entity]Schema),
    defaultValues: {
      // Seus campos padrão aqui
    },
  })

  useEffect(() => {
    if (open && [entity]) {
      reset({
        // Preencha com os dados do item para edição
      })
    } else if (open && ![entity]) {
      reset({
        // Valores padrão para criar novo
      })
    }
  }, [open, [entity], reset])

  const onSubmit = (data: Create[Entity]Input) => {
    if ([entity]) {
      update[Entity]({ id: [entity].id, ...data })
    } else {
      create[Entity](data)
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
            {[entity] ? "Editar Item" : "Novo Item"}
          </DialogTitle>
          <DialogDescription>
            {[entity]
              ? "Atualize as informações do item"
              : "Preencha os dados para criar um novo item"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              {...register("name")}
              placeholder="Digite o nome"
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          {/* Adicione mais campos aqui */}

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
              {isSubmitting
                ? "Salvando..."
                : [entity]
                  ? "Atualizar"
                  : "Criar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
