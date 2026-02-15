"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"

interface ProductDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  productName?: string
  onConfirm: () => void
  isDeleting?: boolean
}

export function ProductDeleteDialog({
  open,
  onOpenChange,
  productName,
  onConfirm,
  isDeleting,
}: ProductDeleteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Confirmar exclusão?</DialogTitle>
          <DialogDescription>
            {productName
              ? `Tem certeza que deseja deletar o produto ${productName}?`
              : "Tem certeza que deseja deletar este produto?"}
          </DialogDescription>
        </DialogHeader>
        <Separator />
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? "Deletando..." : "Deletar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
