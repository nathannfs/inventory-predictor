"use client"

import { LogOut, User } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { logoutAction } from "@/app/actions"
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
  avatar?: string | null
}

function getInitials(name: string) {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (words.length === 0) {
    return "U"
  }

  const first = words[0]?.[0] || ""
  const second = words.length > 1 ? words[1]?.[0] || "" : ""

  return `${first}${second}`.toUpperCase() || "U"
}

export function ProfileMenu({
  collapsed,
  name,
  email,
  avatar,
}: ProfileMenuProps) {
  const initials = getInitials(name)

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
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-xs font-semibold text-foreground">
            {avatar ? (
              <Image
                src={avatar}
                alt={name}
                fill
                sizes="40px"
                className="object-cover"
              />
            ) : (
              <span aria-hidden>{initials}</span>
            )}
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
        className="w-56"
      >
        <DropdownMenuItem asChild>
          <Link
            href="/profile"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors text-muted-foreground hover:bg-muted hover:text-foreground"
            prefetch
          >
            <User className="h-4 w-4" />
            <span>Ir para perfil</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={async () => {
            await logoutAction()
          }}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sair</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
