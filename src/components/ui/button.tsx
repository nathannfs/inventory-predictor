import type { ButtonHTMLAttributes } from "react"
import { tv, type VariantProps } from "tailwind-variants"
import { Slot } from "@/components/ui/slot"
import { cn } from "@/lib/utils"

const buttonVariants = tv({
  base: "inline-flex items-center justify-center gap-2 rounded-md cursor-pointer text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
  variants: {
    variant: {
      primary:
        "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 hover:shadow",
      secondary:
        "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
      outline:
        "border border-border bg-background/80 text-foreground shadow-sm hover:bg-muted/80",
      ghost: "text-foreground hover:bg-muted/70",
      destructive:
        "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
      link: "text-primary underline-offset-4 hover:underline",
    },
    size: {
      sm: "h-9 px-3",
      md: "h-10 px-4",
      lg: "h-11 px-6",
      icon: "h-10 w-10",
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "md",
  },
})

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      type={asChild ? undefined : (type ?? "button")}
      {...props}
    />
  )
}
