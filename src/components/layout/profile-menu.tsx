"use client"

import Image from "next/image"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

interface ProfileMenuProps {
  collapsed: boolean
  name: string
  email: string
  avatar: string
}

export function ProfileMenu({
  collapsed,
  name,
  email,
  avatar,
}: ProfileMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-muted/70",
            collapsed && "justify-center",
          )}
        >
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-border">
            <Image
              src={avatar}
              alt={name}
              fill
              sizes="40px"
              className="object-cover"
            />
          </div>
          <div className={collapsed ? "sr-only" : "min-w-0"}>
            <p className="truncate text-sm font-semibold text-foreground">
              {name}
            </p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align={collapsed ? "center" : "start"}
        className="w-60"
      >
        <div className="flex items-center gap-3 rounded-md px-3 py-2">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-border">
            <Image
              src={avatar}
              alt={name}
              fill
              sizes="40px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {name}
            </p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile" className="text-foreground hover:bg-muted">
            Ir para perfil
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
