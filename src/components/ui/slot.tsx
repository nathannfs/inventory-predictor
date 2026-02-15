import {
  cloneElement,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react"
import { cn } from "@/lib/utils"

export interface SlotProps extends HTMLAttributes<HTMLElement> {
  children?: ReactNode
}

export function Slot({ children, className, ...props }: SlotProps) {
  if (!isValidElement(children)) {
    return null
  }

  return cloneElement(
    children as ReactElement<{ className?: string }>,
    {
      ...props,
      className: cn(
        (children.props as { className?: string }).className,
        className,
      ),
    } as Partial<{ className?: string }>,
  )
}
