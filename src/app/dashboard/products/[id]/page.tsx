import { notFound } from "next/navigation"
import { z } from "zod"

import { db } from "@/api/db"
import { currentStore } from "@/api/session"
import { findProduct } from "@/api/stock-service"
import { DraftButton } from "@/components/action-button"
import { RulesForm } from "@/components/rules-form"
import { SalesChart } from "@/components/sales-chart"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { amount, plural, whenText } from "@/lib/labels"

export default async function ProductPage({
	params,
}: {
	params: Promise<{ id: string }>
}) {
	const { store } = await currentStore()
	const { id } = await params
	const product = z.uuid().safeParse(id).success ? await findProduct(db, store, id) : null
	if (!product) notFound()

	const wait = product.perDay * product.rules.leadTimeDays
	const steps = [
		{ label: "Vende por dia", value: amount(product.perDay) },
		{
			label: `Vende em ${plural(product.rules.leadTimeDays, "dia", "dias")} de espera`,
			value: amount(wait),
		},
		{
			label: product.rules.safetyStock === null ? "Folga calculada" : "Folga definida",
			value: amount(product.safetyStock),
		},
		{ label: "Pedir quando chegar em", value: amount(product.reorderPoint) },
		{ label: "Em estoque", value: amount(product.onHand) },
		{ label: "A caminho", value: amount(product.incoming) },
	]

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h1 className="font-bold text-3xl text-gray-900">{product.title}</h1>
					<p className="mt-2 flex flex-wrap items-center gap-2 text-gray-600 text-sm">
						<StatusBadge status={product.status} />
						{product.sku}. {whenText(product)}.
					</p>
				</div>
				{product.suggestion > 0 ? (
					<DraftButton productId={product.id} quantity={product.suggestion}>
						{product.draft === null ? "Pedir" : "Atualizar rascunho para"}{" "}
						{amount(product.suggestion)}
					</DraftButton>
				) : null}
			</div>
			<Card>
				<CardHeader>
					<CardTitle>Vendas</CardTitle>
				</CardHeader>
				<CardContent>
					{product.days.length > 0 ? (
						<SalesChart days={product.days} perDay={product.perDay} />
					) : (
						<p className="text-gray-700">
							O histórico começa amanhã, com as vendas de hoje.
						</p>
					)}
				</CardContent>
			</Card>
			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Como a conta foi feita</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<dl className="divide-y">
							{steps.map(({ label, value }) => (
								<div key={label} className="flex justify-between gap-4 py-2">
									<dt className="text-gray-700">{label}</dt>
									<dd className="font-semibold text-gray-900 tabular-nums">{value}</dd>
								</div>
							))}
						</dl>
						{product.backtest ? (
							<p className="text-gray-700 text-sm">
								Teste: com os dados até duas semanas atrás, a conta previa{" "}
								{amount(Math.round(product.backtest.predicted))} vendas em{" "}
								{plural(product.backtest.days, "dia", "dias")} com estoque. Foram{" "}
								{amount(product.backtest.actual)}.
							</p>
						) : (
							<p className="text-gray-700 text-sm">
								Ainda falta histórico para testar a previsão deste produto.
							</p>
						)}
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>Regras de compra</CardTitle>
					</CardHeader>
					<CardContent>
						<RulesForm productId={product.id} rules={product.rules} />
					</CardContent>
				</Card>
			</div>
		</div>
	)
}
