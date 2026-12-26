import Link from "next/link"

import { db } from "@/api/db"
import { currentStore } from "@/api/session"
import { type OrderStatus, listOrders } from "@/api/stock-service"
import { OrderButton } from "@/components/action-button"
import { Card, CardContent } from "@/components/ui/card"
import { dayIn, shortDay } from "@/lib/dates"
import { plural } from "@/lib/labels"

const LABEL: Record<OrderStatus, string> = {
	draft: "Rascunho",
	ordered: "Enviado ao fornecedor",
	received: "Recebido",
	canceled: "Cancelado",
}

export default async function OrdersPage() {
	const { store } = await currentStore()
	const orders = await listOrders(db, store)

	return (
		<div className="space-y-6">
			<h1 className="font-bold text-3xl text-gray-900">Pedidos</h1>
			{orders.length === 0 ? (
				<Card>
					<CardContent className="text-gray-700">
						Nenhum pedido ainda. Comece pela tela de Estoque, no botão Pedir.
					</CardContent>
				</Card>
			) : (
				<Card className="py-0">
					<ul className="divide-y">
						{orders.map((order) => (
							<li
								key={order.id}
								className="flex flex-wrap items-center justify-between gap-3 p-4 md:px-6"
							>
								<div>
									<Link
										href={`/dashboard/products/${order.productId}`}
										className="font-semibold text-gray-900 underline-offset-4 hover:underline"
									>
										{order.title}
									</Link>
									<p className="mt-1 text-gray-600 text-sm">
										{plural(order.quantity, "unidade", "unidades")}. {LABEL[order.status]}{" "}
										em {shortDay(dayIn(store.timeZone, order.updatedAt))}.
									</p>
								</div>
								<div className="flex gap-2">
									{order.status === "draft" ? (
										<OrderButton orderId={order.id} step="order" size="sm">
											Marcar como enviado
										</OrderButton>
									) : null}
									{order.status === "ordered" ? (
										<OrderButton orderId={order.id} step="receive" size="sm">
											Recebi
										</OrderButton>
									) : null}
									{order.status === "draft" || order.status === "ordered" ? (
										<OrderButton
											orderId={order.id}
											step="cancel"
											size="sm"
											variant="outline"
										>
											Cancelar
										</OrderButton>
									) : null}
								</div>
							</li>
						))}
					</ul>
				</Card>
			)}
		</div>
	)
}
