import {
  cloneElement,
  type HTMLAttributes,
  isValidElement,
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

  return cloneElement(children, {
    ...props,
    className: cn(children.props.className, className),
  })
}
