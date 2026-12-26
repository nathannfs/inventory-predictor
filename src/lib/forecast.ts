export interface Day {
	day: string
	sold: number
	soldOut: boolean
}

export interface Rules {
	leadTimeDays: number
	coverageDays: number
	// null lets the app work it out from how much the sales vary.
	safetyStock: number | null
	packSize: number
}

export type Status = "out" | "order" | "incoming" | "idle" | "ok"

export interface Plan {
	perDay: number
	safetyStock: number
	reorderPoint: number
	daysLeft: number | null
	daysToOrder: number | null
	suggestion: number
	status: Status
}

export interface Backtest {
	days: number
	predicted: number
	actual: number
}

// Eight whole weeks. A window that is not a multiple of seven counts some
// weekdays more than others, and a shop that sells on Saturdays feels it.
export const WINDOW_DAYS = 56
export const BACKTEST_DAYS = 14
const MIN_TRAINING_DAYS = 28

// Enough stock to get through 95% of the waits for a supplier.
const SERVICE_FACTOR = 1.65

// A day with an empty shelf says nothing about how much people wanted to buy,
// so it stays out of the average instead of counting as zero.
export function demandOf(days: Day[]): { perDay: number; deviation: number } {
	const open = days.filter((day) => !day.soldOut)
	if (open.length === 0) return { perDay: 0, deviation: 0 }

	const perDay = open.reduce((sum, day) => sum + day.sold, 0) / open.length
	if (open.length === 1) return { perDay, deviation: 0 }

	const spread = open.reduce((sum, day) => sum + (day.sold - perDay) ** 2, 0)
	return { perDay, deviation: Math.sqrt(spread / (open.length - 1)) }
}

const roundUpTo = (value: number, pack: number) => Math.ceil(value / pack) * pack

export function planFor({
	days,
	onHand,
	incoming,
	rules,
}: {
	days: Day[]
	onHand: number
	incoming: number
	rules: Rules
}): Plan {
	const { perDay, deviation } = demandOf(days.slice(-WINDOW_DAYS))
	const safetyStock =
		rules.safetyStock ??
		Math.ceil(SERVICE_FACTOR * deviation * Math.sqrt(rules.leadTimeDays))
	const reorderPoint = Math.ceil(perDay * rules.leadTimeDays + safetyStock)

	// What was already ordered counts, or the same purchase is suggested again
	// every day until the truck arrives.
	const position = onHand + incoming
	const needsOrder = reorderPoint > 0 && position <= reorderPoint
	const target = perDay * (rules.leadTimeDays + rules.coverageDays) + safetyStock
	const suggestion = needsOrder
		? roundUpTo(Math.max(target - position, 1), rules.packSize)
		: 0

	let status: Status = "ok"
	if (needsOrder) status = onHand <= 0 ? "out" : "order"
	else if (incoming > 0) status = "incoming"
	else if (perDay === 0) status = "idle"

	return {
		perDay,
		safetyStock,
		reorderPoint,
		daysLeft: perDay > 0 ? Math.floor(Math.max(onHand, 0) / perDay) : null,
		daysToOrder:
			perDay > 0 ? Math.max(0, Math.floor((position - reorderPoint) / perDay)) : null,
		suggestion,
		status,
	}
}

// Hides the last two weeks, forecasts them with what came before and compares.
export function backtest(days: Day[]): Backtest | null {
	const training = days.slice(0, -BACKTEST_DAYS).slice(-WINDOW_DAYS)
	if (training.length < MIN_TRAINING_DAYS) return null

	const hidden = days.slice(-BACKTEST_DAYS).filter((day) => !day.soldOut)
	if (hidden.length === 0) return null

	return {
		days: hidden.length,
		predicted: demandOf(training).perDay * hidden.length,
		actual: hidden.reduce((sum, day) => sum + day.sold, 0),
	}
}

// Total miss over total sales, so a product that sells two a month cannot
// dominate the number. Null when nothing was sold in the period.
export function forecastError(results: (Backtest | null)[]): number | null {
	let missed = 0
	let sold = 0
	for (const result of results) {
		if (!result) continue
		missed += Math.abs(result.predicted - result.actual)
		sold += result.actual
	}
	return sold > 0 ? missed / sold : null
}
