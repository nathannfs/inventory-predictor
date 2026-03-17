"use client"

import {
  ChevronDown,
  ChevronRight,
  CreditCard,
  Factory,
  LayoutGrid,
  Package,
  PanelLeft,
  Settings,
  Sliders,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { type ReactNode, useMemo, useState } from "react"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { UserProfileWrapper } from "@/components/layout/user-profile-wrapper"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Separator } from "../ui/separator"

interface NavItem {
  href?: string
  label: string
  icon?: React.ComponentType<{ className?: string }>
  subItems?: NavItem[]
}

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/suppliers", label: "Suppliers", icon: Factory },
  { href: "/billing", label: "Billing", icon: CreditCard },
  {
    label: "Configurações",
    icon: Settings,
    subItems: [{ href: "/settings", label: "Preferências", icon: Sliders }],
  },
]

function findNavItem(
  pathname: string,
  items: NavItem[] = navItems,
  parentLabel?: string,
): { section: string | undefined; page: string } | null {
  for (const item of items) {
    if (item.href === pathname) {
      return {
        section: parentLabel || undefined,
        page: item.label,
      }
    }

    if (item.subItems) {
      const found = findNavItem(pathname, item.subItems, item.label)
      if (found) return found
    }
  }

  return null
}

export function PrivateShell({
  children,
  userId,
  userName,
  userEmail,
}: {
  children: ReactNode
  userId?: string
  userName?: string | null
  userEmail?: string
}) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [expandedItems, setExpandedItems] = useState<string[]>([])

  const breadcrumb = useMemo(() => {
    const found = findNavItem(pathname)

    if (found) return found

    // Fallback para páginas que não estão no navItems
    if (pathname === "/profile") {
      return { section: "Conta", page: "Perfil" }
    }
    if (pathname === "/billing") {
      return { section: undefined, page: "Billing & Subscription" }
    }

    return { section: undefined, page: "Página" }
  }, [pathname])

  const toggleExpanded = (label: string) => {
    setExpandedItems((prev) =>
      prev.includes(label)
        ? prev.filter((item) => item !== label)
        : [...prev, label],
    )
  }

  const renderNavItem = (item: NavItem, level: number = 0): React.ReactNode => {
    const Icon = item.icon
    const hasSubItems = item.subItems && item.subItems.length > 0
    const isExpanded = expandedItems.includes(item.label)
    const isActive = item.href ? pathname === item.href : false

    if (hasSubItems) {
      return (
        <div key={item.label}>
          <button
            type="button"
            onClick={() => toggleExpanded(item.label)}
            className={cn(
              "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
              collapsed && "justify-center",
            )}
            aria-label={item.label}
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            <span
              className={cn(
                "flex-1 truncate text-left",
                collapsed && "sr-only",
              )}
            >
              {item.label}
            </span>
            {!collapsed && (
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 transition-transform",
                  isExpanded && "rotate-180",
                )}
              />
            )}
          </button>
          {isExpanded && !collapsed && (
            <div className="space-y-1 pl-6">
              {item.subItems?.map((subItem) =>
                renderNavItem(subItem, level + 1),
              )}
            </div>
          )}
        </div>
      )
    }

    return (
      <Link
        key={item.href}
        href={item.href || "#"}
        className={cn(
          "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
          isActive
            ? "bg-muted text-foreground"
            : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
          collapsed && "justify-center",
        )}
        aria-label={item.label}
        prefetch
      >
        {Icon && <Icon className="h-4 w-4 shrink-0" />}
        <span className={cn("truncate", collapsed && "sr-only")}>
          {item.label}
        </span>
      </Link>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside
        className={cn(
          "sticky top-0 h-screen border-r border-border bg-card transition-all duration-200",
          collapsed ? "w-16" : "w-64",
          "shrink-0",
        )}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center gap-3 border-b border-border px-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              IP
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  Inventory Predictor
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Global Platform
                </p>
              </div>
            )}
          </div>

          <div className="flex-1 p-3">
            <nav className="space-y-1">
              {navItems.map((item) => renderNavItem(item))}
            </nav>
          </div>

          <div className="border-t border-border p-3">
            <UserProfileWrapper
              collapsed={collapsed}
              userId={userId}
              userName={userName}
              userEmail={userEmail}
            />
          </div>
        </div>
      </aside>

      <div className="flex h-screen min-h-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border bg-background/80 px-2 backdrop-blur">
          <div className="flex items-center gap-3">
            <Button
              size="icon"
              variant="ghost"
              aria-label={collapsed ? "Expandir sidebar" : "Recolher sidebar"}
              onClick={() => setCollapsed((prev) => !prev)}
            >
              <PanelLeft className="h-4 w-4" />
            </Button>
            <Separator orientation="vertical" className="mr-2 h-4" />
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {breadcrumb.section && (
                <>
                  <span>{breadcrumb.section}</span>
                  <ChevronRight className="h-4 w-4" />
                </>
              )}
              <span className="font-medium text-foreground">
                {breadcrumb.page}
              </span>
            </div>
          </div>
          <ThemeToggle />
        </header>
        <main
          className="min-h-0 flex-1 overflow-auto px-6 py-4"
          style={{ scrollbarGutter: "stable" }}
        >
          {children}
        </main>
      </div>
    </div>
  )
}
