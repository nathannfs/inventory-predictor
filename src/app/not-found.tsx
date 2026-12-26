import Link from "next/link"

import { Button } from "@/components/ui/button"

export default function NotFound() {
	return (
		<main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 p-4 text-center">
			<h1 className="font-bold text-3xl text-gray-900">Página não encontrada</h1>
			<p className="text-gray-700">O endereço mudou ou nunca existiu.</p>
			<Button asChild>
				<Link href="/">Voltar ao início</Link>
			</Button>
		</main>
	)
}
