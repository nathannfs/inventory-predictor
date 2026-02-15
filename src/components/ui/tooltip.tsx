"use client"

import {
  cloneElement,
  createContext,
  type FocusEvent,
  type HTMLAttributes,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
  useContext,
  useId,
  useMemo,
  useState,
} from "react"
import { cn } from "@/lib/utils"

interface TooltipContextValue {
  contentId: string
  open: boolean
  setOpen: (open: boolean) => void
}

const TooltipContext = createContext<TooltipContextValue | null>(null)

export function TooltipProvider({ children }: { children: ReactNode }) {
  return <>{children}</>
}

export function Tooltip({ children }: { children: ReactNode }) {
  const contentId = useId()
  const [open, setOpen] = useState(false)

  const value = useMemo(() => ({ contentId, open, setOpen }), [contentId, open])

  return (
    <TooltipContext.Provider value={value}>{children}</TooltipContext.Provider>
  )
}

function useTooltipContext(component: string) {
  const context = useContext(TooltipContext)
  if (!context) {
    throw new Error(`${component} must be used within Tooltip`)
  }
  return context
}

export interface TooltipTriggerProps {
  asChild?: boolean
  children: ReactNode
}

export function TooltipTrigger({ asChild, children }: TooltipTriggerProps) {
  const { contentId, open, setOpen } = useTooltipContext("TooltipTrigger")

  const composeHandlers = <T extends SyntheticEvent>(
    original?: (event: T) => void,
    next?: (event: T) => void,
  ) => {
    return (event: T) => {
      original?.(event)
      next?.(event)
    }
  }

  const triggerProps = {
    "aria-describedby": open ? contentId : undefined,
    onFocus: () => setOpen(true),
    onBlur: () => setOpen(false),
    onMouseEnter: () => setOpen(true),
    onMouseLeave: () => setOpen(false),
  }

  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{
      onFocus?: (event: FocusEvent<HTMLElement>) => void
      onBlur?: (event: FocusEvent<HTMLElement>) => void
      onMouseEnter?: (event: MouseEvent<HTMLElement>) => void
      onMouseLeave?: (event: MouseEvent<HTMLElement>) => void
    }>

    return cloneElement(child, {
      ...triggerProps,
      ...child.props,
      onFocus: composeHandlers(child.props.onFocus, triggerProps.onFocus),
      onBlur: composeHandlers(child.props.onBlur, triggerProps.onBlur),
      onMouseEnter: composeHandlers(
        child.props.onMouseEnter,
        triggerProps.onMouseEnter,
      ),
      onMouseLeave: composeHandlers(
        child.props.onMouseLeave,
        triggerProps.onMouseLeave,
      ),
    })
  }

  return (
    <button type="button" {...triggerProps}>
      {children}
    </button>
  )
}

export interface TooltipContentProps extends HTMLAttributes<HTMLDivElement> {}

export function TooltipContent({ className, ...props }: TooltipContentProps) {
  const { contentId, open } = useTooltipContext("TooltipContent")

  return (
    <div
      id={contentId}
      role="tooltip"
      aria-hidden={!open}
      data-state={open ? "open" : "closed"}
      className={cn(
        "z-50 rounded-md border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md transition-opacity data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0",
        className,
      )}
      {...props}
    />
  )
}
