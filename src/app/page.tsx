import { CalendarClock, PackageX, Truck } from "lucide-react"
import Link from "next/link"

import { Brand } from "@/components/brand"
import { Button } from "@/components/ui/button"

const FEATURES = [
	{
		icon: CalendarClock,
		title: "Até quando dá para esperar",
		text: "A conta junta o ritmo de venda com o prazo do fornecedor e mostra em quantos dias pedir.",
	},
	{
		icon: PackageX,
		title: "Dia sem estoque não conta",
		text: "Prateleira vazia não vende. Esses dias ficam fora da média, para a previsão não encolher.",
	},
	{
		icon: Truck,
		title: "O que está a caminho entra",
		text: "Pedido já feito é descontado, e a mesma compra não aparece de novo no dia seguinte.",
	},
]

export default function HomePage() {
	return (
		<div className="flex min-h-screen flex-col bg-gray-50">
			<header className="border-b bg-white">
				<div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
					<Brand href="/" />
					<Button asChild variant="ghost">
						<Link href="/login">Entrar</Link>
					</Button>
				</div>
			</header>
			<main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 sm:py-24">
				<h1 className="max-w-2xl font-bold text-4xl text-gray-900 sm:text-5xl">
					Saiba o que comprar antes de faltar.
				</h1>
				<p className="mt-6 max-w-xl text-gray-700 text-lg">
					Para loja que vende todo dia e espera o fornecedor. Você vê o que pedir hoje,
					quanto pedir e por que a conta deu isso.
				</p>
				<div className="mt-8 flex flex-wrap gap-3">
					<Button asChild size="lg">
						<Link href="/login">Ver a demonstração</Link>
					</Button>
					<Button asChild size="lg" variant="outline">
						<Link href="/register">Criar conta</Link>
					</Button>
				</div>
				<ul className="mt-20 grid gap-10 sm:grid-cols-3">
					{FEATURES.map(({ icon: Icon, title, text }) => (
						<li key={title}>
							<Icon className="size-6 text-emerald-700" />
							<h2 className="mt-3 font-semibold text-gray-900 text-lg">{title}</h2>
							<p className="mt-2 text-gray-700">{text}</p>
						</li>
					))}
				</ul>
			</main>
			<footer className="border-t bg-white px-4 py-6 text-center text-gray-600 text-sm">
				Projeto de demonstração de{" "}
				<a href="https://www.nathannfs.com" className="underline">
					Nathan Ferreira Santos
				</a>
			</footer>
		</div>
	)
}
