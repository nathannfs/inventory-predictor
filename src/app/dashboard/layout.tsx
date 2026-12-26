import { currentStore } from "@/api/session"
import { Brand } from "@/components/brand"
import { DashboardNav, SignOut } from "@/components/dashboard-nav"

export default async function DashboardLayout({
	children,
}: {
	children: React.ReactNode
}) {
	const { user } = await currentStore()
	return (
		<div className="min-h-screen bg-gray-50 md:grid md:grid-cols-[14rem_1fr] md:grid-rows-[auto_1fr]">
			<header className="flex items-center justify-between border-b bg-white px-4 py-3 md:col-span-2 md:px-6">
				<Brand href="/dashboard" />
				<div className="flex items-center gap-2 text-gray-700 text-sm">
					<span className="max-w-24 truncate">{user.name}</span>
					<SignOut />
				</div>
			</header>
			<DashboardNav />
			<main className="min-w-0 p-4 md:p-6">{children}</main>
		</div>
	)
}
