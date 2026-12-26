import type { Plan, Status } from "./forecast"

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 })

export const amount = (value: number) => number.format(value)
export const plural = (value: number, one: string, many: string) =>
	`${amount(value)} ${value === 1 ? one : many}`

export const STATUS: Record<Status, { label: string; className: string }> = {
	out: { label: "Acabou", className: "bg-red-100 text-red-900" },
	order: { label: "Pedir agora", className: "bg-amber-100 text-amber-900" },
	incoming: { label: "A caminho", className: "bg-sky-100 text-sky-900" },
	ok: { label: "Tranquilo", className: "bg-emerald-100 text-emerald-900" },
	idle: { label: "Sem venda", className: "bg-gray-200 text-gray-800" },
}

export function whenText(plan: Pick<Plan, "status" | "daysLeft" | "daysToOrder">) {
	if (plan.status === "idle" || plan.daysLeft === null) return "Sem venda no período"
	if (plan.status === "out") return "Sem estoque"
	const lasts = `Dura ${plural(plan.daysLeft, "dia", "dias")}`
	if (plan.status === "order" || !plan.daysToOrder) return lasts
	return `${lasts}, pedir em ${plural(plan.daysToOrder, "dia", "dias")}`
}
