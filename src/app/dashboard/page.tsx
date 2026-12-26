import Link from "next/link"

import { db } from "@/api/db"
import { currentStore } from "@/api/session"
import { type ProductPlan, overview } from "@/api/stock-service"
import { DraftButton, SampleButton } from "@/components/action-button"
import { Stat } from "@/components/stat"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { BACKTEST_DAYS } from "@/lib/forecast"
import { amount, plural, whenText } from "@/lib/labels"

function EmptyStore() {
	return (
		<Card>
			<CardContent className="space-y-4">
				<h2 className="font-semibold text-gray-900 text-lg">Sua loja está vazia</h2>
				<p className="max-w-xl text-gray-700">
					Conecte uma loja da Shopify em Configurações, ou carregue a loja de exemplo para
					ver como a conta funciona.
				</p>
				<SampleButton>Carregar loja de exemplo</SampleButton>
			</CardContent>
		</Card>
	)
}

function Row({ plan }: { plan: ProductPlan }) {
	return (
		<li className="grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:items-center md:px-6">
			<div className="min-w-0">
				<div className="flex flex-wrap items-center gap-2">
					<Link
						href={`/dashboard/products/${plan.id}`}
						className="font-semibold text-gray-900 underline-offset-4 hover:underline"
					>
						{plan.title}
					</Link>
					<StatusBadge status={plan.status} />
				</div>
				<p className="mt-1 text-gray-600 text-sm">
					{plan.status === "out"
						? `Sem estoque, vende ${amount(plan.perDay)} por dia.`
						: `${amount(plan.onHand)} em estoque, vende ${amount(plan.perDay)} por dia. ${whenText(plan)}.`}
				</p>
				{plan.incoming > 0 ? (
					<p className="text-gray-600 text-sm">
						{plural(plan.incoming, "unidade", "unidades")} a caminho.
					</p>
				) : null}
			</div>
			{plan.suggestion > 0 ? (
				plan.draft === null ? (
					<DraftButton productId={plan.id} quantity={plan.suggestion} size="sm">
						Pedir {amount(plan.suggestion)}
					</DraftButton>
				) : (
					<Link
						href="/dashboard/orders"
						className="text-emerald-800 text-sm underline underline-offset-4"
					>
						Rascunho de {amount(plan.draft)}
					</Link>
				)
			) : null}
		</li>
	)
}

export default async function DashboardPage() {
	const { store } = await currentStore()
	const { products, error } = await overview(db, store)
	const toOrder = products.filter((plan) => plan.suggestion > 0)
	const next = products
		.filter((plan) => plan.suggestion === 0 && plan.daysToOrder !== null)
		.sort((a, b) => (a.daysToOrder ?? 0) - (b.daysToOrder ?? 0))[0]

	return (
		<div className="space-y-6">
			<h1 className="font-bold text-3xl text-gray-900">Estoque</h1>
			{products.length === 0 ? (
				<EmptyStore />
			) : (
				<>
					<div className="grid gap-4 sm:grid-cols-3">
						<Stat
							title="Para pedir agora"
							value={amount(toOrder.length)}
							note={`de ${plural(products.length, "produto", "produtos")}`}
						/>
						<Stat
							title="Próximo pedido"
							value={next ? plural(next.daysToOrder ?? 0, "dia", "dias") : "Nenhum"}
							note={next?.title}
						/>
						<Stat
							title="Erro da previsão"
							value={error === null ? "Sem dados" : `${amount(error * 100)}%`}
							note={`nos últimos ${BACKTEST_DAYS} dias`}
						/>
					</div>
					<Card className="py-0">
						<ul className="divide-y">
							{products.map((plan) => (
								<Row key={plan.id} plan={plan} />
							))}
						</ul>
					</Card>
				</>
			)}
		</div>
	)
}
