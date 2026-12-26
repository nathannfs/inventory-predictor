"use client"

import { ClipboardList, LogOut, Package, Settings } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const LINKS = [
	{ href: "/dashboard", label: "Estoque", icon: Package },
	{ href: "/dashboard/orders", label: "Pedidos", icon: ClipboardList },
	{ href: "/dashboard/settings", label: "Configurações", icon: Settings },
]

export function DashboardNav() {
	const pathname = usePathname()
	return (
		<nav
			aria-label="Principal"
			className="flex gap-1 border-b bg-white p-2 md:flex-col md:border-r md:border-b-0 md:p-4"
		>
			{LINKS.map(({ href, label, icon: Icon }) => {
				const active =
					href === pathname ||
					(href === "/dashboard" && pathname.startsWith("/dashboard/products"))
				return (
					<Link
						key={href}
						href={href}
						aria-current={active ? "page" : undefined}
						className={cn(
							"flex flex-1 items-center justify-center gap-2 rounded-md px-2 py-2 font-medium text-gray-700 text-sm hover:bg-gray-100 md:flex-none md:justify-start md:px-3",
							active && "bg-emerald-50 text-emerald-900",
						)}
					>
						<Icon className="hidden size-4 sm:block" />
						{label}
					</Link>
				)
			})}
		</nav>
	)
}

export function SignOut() {
	return (
		<Button
			variant="ghost"
			size="sm"
			aria-label="Sair"
			onClick={async () => {
				const { error } = await authClient.signOut()
				if (error) toast.error("Não deu para sair agora.")
				else window.location.href = "/login"
			}}
		>
			<LogOut className="size-4" />
		</Button>
	)
}
