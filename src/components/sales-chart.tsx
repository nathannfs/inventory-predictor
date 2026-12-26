import { shortDay } from "@/lib/dates"
import type { Day } from "@/lib/forecast"
import { amount } from "@/lib/labels"
import { cn } from "@/lib/utils"

export function SalesChart({ days, perDay }: { days: Day[]; perDay: number }) {
	const top = Math.max(1, perDay, ...days.map((day) => day.sold))
	const sold = days.reduce((sum, day) => sum + day.sold, 0)
	const out = days.filter((day) => day.soldOut).length

	return (
		<figure>
			<div
				role="img"
				aria-label={`${amount(sold)} vendidas em ${days.length} dias, ${out} deles sem estoque. Média de ${amount(perDay)} por dia.`}
				className="relative flex h-44 items-end gap-px sm:gap-0.5"
			>
				{days.map((day) => (
					<div
						key={day.day}
						title={`${shortDay(day.day)}: ${day.soldOut ? "sem estoque" : `${day.sold} vendidas`}`}
						className={cn(
							"min-w-0 flex-1 rounded-t-sm",
							day.soldOut ? "bg-red-200" : "bg-emerald-700",
						)}
						style={{ height: day.soldOut ? "100%" : `${(day.sold / top) * 100}%` }}
					/>
				))}
				<div
					className="absolute inset-x-0 border-gray-900 border-t border-dashed"
					style={{ bottom: `${(perDay / top) * 100}%` }}
				/>
			</div>
			<div className="mt-2 flex justify-between text-gray-600 text-sm">
				<span>{days[0] ? shortDay(days[0].day) : ""}</span>
				<span>{days.length > 1 ? shortDay(days[days.length - 1].day) : ""}</span>
			</div>
			<figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-gray-700 text-sm">
				<span className="flex items-center gap-2">
					<span className="size-3 rounded-sm bg-emerald-700" /> Vendidas no dia
				</span>
				{out > 0 ? (
					<span className="flex items-center gap-2">
						<span className="size-3 rounded-sm bg-red-200" /> Sem estoque, fora da média
					</span>
				) : null}
				<span className="flex items-center gap-2">
					<span className="w-4 border-gray-900 border-t border-dashed" /> Média usada na
					conta
				</span>
			</figcaption>
		</figure>
	)
}
