"use client"

import {
  type ButtonHTMLAttributes,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"
import { Slot } from "@/components/ui/slot"
import { cn } from "@/lib/utils"

interface DropdownMenuContextValue {
  open: boolean
  setOpen: (open: boolean) => void
  menuRef: RefObject<HTMLDivElement | null>
  contentId: string
}

const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(null)

function useDropdownMenuContext(component: string) {
  const context = useContext(DropdownMenuContext)
  if (!context) {
    throw new Error(`${component} must be used within DropdownMenu`)
  }
  return context
}

export interface DropdownMenuProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: ReactNode
}

export function DropdownMenu({
  open: openProp,
  onOpenChange,
  children,
}: DropdownMenuProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const isControlled = typeof openProp === "boolean"
  const open = isControlled ? (openProp as boolean) : uncontrolledOpen
  const menuRef = useRef<HTMLDivElement>(null)
  const contentId = useId()

  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(nextOpen)
      }
      onOpenChange?.(nextOpen)
    },
    [isControlled, onOpenChange],
  )

  useEffect(() => {
    const handleClick = (event: globalThis.MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
      }
    }

    if (open) {
      document.addEventListener("mousedown", handleClick)
      document.addEventListener("keydown", handleKey)
    }

    return () => {
      document.removeEventListener("mousedown", handleClick)
      document.removeEventListener("keydown", handleKey)
    }
  }, [open, setOpen])

  const contextValue = useMemo(
    () => ({ open, setOpen, menuRef, contentId }),
    [open, setOpen, contentId],
  )

  return (
    <DropdownMenuContext.Provider value={contextValue}>
      <div className="relative" ref={menuRef}>
        {children}
      </div>
    </DropdownMenuContext.Provider>
  )
}

export interface DropdownMenuTriggerProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
}

export function DropdownMenuTrigger({
  asChild = false,
  className,
  onClick,
  type,
  ...props
}: DropdownMenuTriggerProps) {
  const { open, setOpen, contentId } = useDropdownMenuContext(
    "DropdownMenuTrigger",
  )
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      type={asChild ? undefined : (type ?? "button")}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={contentId}
      onClick={(event) => {
        onClick?.(event)
        setOpen(!open)
      }}
      className={cn("cursor-pointer", className)}
      {...props}
    />
  )
}

export interface DropdownMenuContentProps
  extends HTMLAttributes<HTMLDivElement> {
  align?: "start" | "center" | "end"
  side?: "top" | "bottom"
}

export function DropdownMenuContent({
  align = "end",
  side = "bottom",
  className,
  children,
  ...props
}: DropdownMenuContentProps) {
  const { open, contentId } = useDropdownMenuContext("DropdownMenuContent")

  if (!open) return null

  return (
    <div
      id={contentId}
      role="menu"
      className={cn(
        "absolute z-50 min-w-48 rounded-md border border-border bg-card p-2 shadow-xl",
        side === "top" ? "bottom-full mb-2" : "top-full mt-2",
        align === "start" && "left-0",
        align === "center" && "left-1/2 -translate-x-1/2",
        align === "end" && "right-0",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export interface DropdownMenuItemProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
  closeOnSelect?: boolean
}

export function DropdownMenuItem({
  asChild = false,
  closeOnSelect = true,
  className,
  onClick,
  type,
  ...props
}: DropdownMenuItemProps) {
  const { setOpen } = useDropdownMenuContext("DropdownMenuItem")
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      type={asChild ? undefined : (type ?? "button")}
      role="menuitem"
      onClick={(event) => {
        onClick?.(event)
        if (closeOnSelect) {
          setOpen(false)
        }
      }}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
        className,
      )}
      {...props}
    />
  )
}

export function DropdownMenuSeparator({
  className,
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("my-1 h-px bg-border", className)} />
}
