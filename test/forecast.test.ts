import { describe, expect, it } from "vitest"

import { addDays, dayIn, daysBetween } from "@/lib/dates"
import { type Day, backtest, demandOf, forecastError, planFor } from "@/lib/forecast"

const series = (sales: (number | "out")[]): Day[] =>
	sales.map((value, index) => ({
		day: addDays("2026-01-01", index),
		sold: value === "out" ? 0 : value,
		soldOut: value === "out",
	}))
const steady = (length: number, sold: number) =>
	series(Array.from({ length }, () => sold))
const rules = { leadTimeDays: 10, coverageDays: 30, safetyStock: 5, packSize: 1 }

describe("dates", () => {
	it("keeps a late sale on the local day", () => {
		expect(dayIn("America/Sao_Paulo", new Date("2026-03-11T01:30:00Z"))).toBe(
			"2026-03-10",
		)
	})

	it("crosses months and years", () => {
		expect(daysBetween("2026-12-30", "2027-01-02")).toEqual([
			"2026-12-30",
			"2026-12-31",
			"2027-01-01",
			"2027-01-02",
		])
	})
})

describe("demand", () => {
	it("leaves out the days without stock", () => {
		expect(demandOf(series([4, 4, "out", "out", 4])).perDay).toBe(4)
	})

	it("is zero without a single day on the shelf", () => {
		expect(demandOf(series(["out", "out"]))).toEqual({ perDay: 0, deviation: 0 })
	})
})

describe("plan", () => {
	const days = steady(56, 2)

	it("orders at the reorder point and not one unit before", () => {
		expect(planFor({ days, onHand: 26, incoming: 0, rules })).toMatchObject({
			reorderPoint: 25,
			suggestion: 0,
			status: "ok",
		})
		expect(planFor({ days, onHand: 25, incoming: 0, rules })).toMatchObject({
			suggestion: 60,
			status: "order",
		})
	})

	it("counts what is already on the way", () => {
		expect(planFor({ days, onHand: 3, incoming: 60, rules })).toMatchObject({
			suggestion: 0,
			status: "incoming",
		})
	})

	it("rounds up to whole boxes", () => {
		const plan = planFor({
			days,
			onHand: 25,
			incoming: 0,
			rules: { ...rules, packSize: 25 },
		})
		expect(plan.suggestion).toBe(75)
	})

	it("says zero days left, not nothing, when the shelf is empty", () => {
		expect(planFor({ days, onHand: 0, incoming: 0, rules })).toMatchObject({
			daysLeft: 0,
			status: "out",
		})
	})

	it("asks for nothing when nothing sells", () => {
		const plan = planFor({
			days: steady(56, 0),
			onHand: 0,
			incoming: 0,
			rules: { ...rules, safetyStock: null },
		})
		expect(plan).toMatchObject({ suggestion: 0, status: "idle", daysLeft: null })
	})

	it("keeps more slack when sales swing more", () => {
		const automatic = { ...rules, safetyStock: null }
		const calm = planFor({ days, onHand: 99, incoming: 0, rules: automatic })
		const wild = planFor({
			days: series(Array.from({ length: 56 }, (_, index) => (index % 2 ? 4 : 0))),
			onHand: 99,
			incoming: 0,
			rules: automatic,
		})
		expect(calm.perDay).toBe(wild.perDay)
		expect(calm.safetyStock).toBe(0)
		expect(wild.safetyStock).toBeGreaterThan(5)
	})

	it("forgets sales older than eight weeks", () => {
		const old = steady(20, 50)
		expect(
			planFor({ days: [...old, ...days], onHand: 9, incoming: 0, rules }).perDay,
		).toBe(2)
	})
})

describe("backtest", () => {
	it("never sees the days it is tested on", () => {
		const days = [...steady(56, 2), ...steady(14, 3)]
		expect(backtest(days)).toEqual({ days: 14, predicted: 28, actual: 42 })
	})

	it("stays quiet with too little history", () => {
		expect(backtest(steady(41, 2))).toBeNull()
	})

	it("weighs each product by how much it sells", () => {
		const error = forecastError([
			{ days: 14, predicted: 110, actual: 100 },
			{ days: 14, predicted: 0, actual: 2 },
			null,
		])
		expect(error).toBeCloseTo(12 / 102)
	})
})
