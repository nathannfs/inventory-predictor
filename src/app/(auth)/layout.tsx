import { Brand } from "@/components/brand"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
	return (
		<main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gray-50 p-4">
			<Brand href="/" />
			<div className="w-full max-w-md">{children}</div>
		</main>
	)
}
