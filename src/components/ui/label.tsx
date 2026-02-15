import type { ReactNode } from "react"
import { tv } from "tailwind-variants"
import { cn } from "@/lib/utils"

const labelVariants = tv({
  base: "mb-1.5 block text-sm font-medium text-foreground",
})

export interface LabelProps {
  htmlFor: string
  children: ReactNode
  className?: string
}

export function Label({ className, htmlFor, children }: LabelProps) {
  return (
    <label htmlFor={htmlFor} className={cn(labelVariants(), className)}>
      {children}
    </label>
  )
}
