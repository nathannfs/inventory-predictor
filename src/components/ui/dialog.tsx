"use client"

import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useRef,
} from "react"
import { cn } from "@/lib/utils"

interface DialogContextValue {
  open: boolean
  onOpenChange: (open: boolean) => void
  dialogId: string
  dialogRef: RefObject<HTMLDialogElement | null>
}

const DialogContext = createContext<DialogContextValue | null>(null)

export interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}

export function Dialog({ open, onOpenChange, children }: DialogProps) {
  const dialogId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    }

    if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <DialogContext.Provider value={{ open, onOpenChange, dialogId, dialogRef }}>
      {children}
    </DialogContext.Provider>
  )
}

function useDialogContext(component: string) {
  const context = useContext(DialogContext)
  if (!context) {
    throw new Error(`${component} must be used within Dialog`)
  }
  return context
}

export interface DialogContentProps extends HTMLAttributes<HTMLDialogElement> {}

export function DialogContent({
  className,
  children,
  ...props
}: DialogContentProps) {
  const { onOpenChange, dialogRef, dialogId } =
    useDialogContext("DialogContent")

  return (
    <dialog
      ref={dialogRef}
      id={dialogId}
      className={cn(
        "fixed left-1/2 top-1/2 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg border border-border/80 bg-card/95 p-0 text-foreground shadow-2xl ring-1 ring-border/40 backdrop-blur",
        className,
      )}
      onClose={() => onOpenChange(false)}
      onCancel={(event) => {
        event.preventDefault()
        onOpenChange(false)
      }}
      onClick={(event) => {
        if (event.currentTarget === event.target) {
          onOpenChange(false)
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault()
          onOpenChange(false)
        }
      }}
      {...props}
    >
      <div className="flex max-h-[calc(100vh-120px)] flex-col gap-5 overflow-y-auto p-6">
        {children}
      </div>
    </dialog>
  )
}

export function DialogHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-2", className)} {...props} />
}

export function DialogTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("text-lg font-semibold", className)} {...props} />
}

export function DialogDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-sm text-muted-foreground", className)} {...props} />
  )
}

export function DialogFooter({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-center justify-end gap-2", className)}
      {...props}
    />
  )
}
