import type { ButtonHTMLAttributes } from "react"
import { tv } from "tailwind-variants"
import { cn } from "@/lib/utils"

const switchVariants = tv({
  base: "relative inline-flex h-6 w-11 items-center rounded-full border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
  variants: {
    checked: {
      true: "bg-primary",
      false: "bg-muted",
    },
  },
})

const thumbVariants = tv({
  base: "inline-block h-5 w-5 rounded-full bg-background shadow transition-transform",
  variants: {
    checked: {
      true: "translate-x-5",
      false: "translate-x-1",
    },
  },
})

export interface SwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  checked: boolean
  onCheckedChange?: (checked: boolean) => void
}

export function Switch({
  checked,
  onCheckedChange,
  className,
  disabled,
  ...props
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-state={checked ? "checked" : "unchecked"}
      className={cn(switchVariants({ checked }), className)}
      disabled={disabled}
      onClick={() => {
        if (!disabled) onCheckedChange?.(!checked)
      }}
      {...props}
    >
      <span aria-hidden="true" className={thumbVariants({ checked })} />
    </button>
  )
}
