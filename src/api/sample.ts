import { eq } from "drizzle-orm"

import type { Db } from "./db"
import {
	products,
	purchaseOrders,
	salesDaily,
	shopifyConnections,
	stockLevels,
	stores,
} from "./db/schema"

import { addDays, daysBetween } from "@/lib/dates"

interface SampleProduct {
	sku: string
	title: string
	perDay: number
	// Stock on hand, told in days of sale so the sample makes sense on any date.
	daysOfStock: number
	leadTimeDays: number
	packSize?: number
	ordered?: number
	trackedDays?: number
	outFrom?: number
	outTo?: number
}

const HISTORY_DAYS = 90

const SAMPLE: SampleProduct[] = [
	{
		sku: "CAM-LIN-BR",
		title: "Camisa de linho branca",
		perDay: 6,
		daysOfStock: 4,
		leadTimeDays: 12,
		packSize: 12,
	},
	{
		sku: "CAL-JNS-AZ",
		title: "Calça jeans reta azul",
		perDay: 4.5,
		daysOfStock: 38,
		leadTimeDays: 15,
		packSize: 6,
	},
	{
		sku: "VES-FLR-M",
		title: "Vestido midi florido",
		perDay: 3.2,
		daysOfStock: 0,
		leadTimeDays: 20,
		packSize: 4,
		outFrom: 6,
		outTo: 1,
	},
	{
		sku: "CAM-BAS-PT",
		title: "Camiseta básica preta",
		perDay: 11,
		daysOfStock: 9,
		leadTimeDays: 10,
		packSize: 20,
	},
	{
		sku: "SAI-PLI-VD",
		title: "Saia plissada verde",
		perDay: 1.8,
		daysOfStock: 55,
		leadTimeDays: 20,
		packSize: 4,
	},
	{
		sku: "BLZ-ALF-CZ",
		title: "Blazer de alfaiataria cinza",
		perDay: 0.9,
		daysOfStock: 12,
		leadTimeDays: 25,
		ordered: 40,
	},
	{
		sku: "BER-SAR-BG",
		title: "Bermuda de sarja bege",
		perDay: 5,
		daysOfStock: 14,
		leadTimeDays: 10,
		packSize: 10,
		outFrom: 34,
		outTo: 22,
	},
	{
		sku: "REG-CAN-BR",
		title: "Regata canelada branca",
		perDay: 7.5,
		daysOfStock: 60,
		leadTimeDays: 8,
		packSize: 20,
	},
	{
		sku: "TRI-LEV-MR",
		title: "Tricô leve marrom",
		perDay: 0.6,
		daysOfStock: 90,
		leadTimeDays: 18,
	},
	{
		sku: "MAC-UTI-OL",
		title: "Macacão utilitário oliva",
		perDay: 1.4,
		daysOfStock: 16,
		leadTimeDays: 22,
		packSize: 2,
	},
	{
		sku: "CIN-COU-CA",
		title: "Cinto de couro caramelo",
		perDay: 2.2,
		daysOfStock: 45,
		leadTimeDays: 7,
		packSize: 10,
	},
	{
		sku: "JAQ-JNS-OV",
		title: "Jaqueta jeans oversized",
		perDay: 2.6,
		daysOfStock: 48,
		leadTimeDays: 15,
		trackedDays: 24,
	},
]

// Sunday to Saturday. The seven add up to 7, so the average stays at perDay.
const WEEKDAY = [0.7, 0.7, 0.8, 0.9, 1, 1.3, 1.6]

function randomFrom(text: string): () => number {
	let state = 0
	for (const letter of text) state = (Math.imul(state, 31) + letter.charCodeAt(0)) | 0
	return () => {
		state = (state + 0x6d2b79f5) | 0
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
	}
}

function salesOf(item: SampleProduct, today: string) {
	const random = randomFrom(item.sku)
	const last = addDays(today, -1)
	const first = addDays(last, 1 - (item.trackedDays ?? HISTORY_DAYS))
	return daysBetween(first, last).map((day, index, all) => {
		const ago = all.length - index
		const soldOut =
			item.outFrom !== undefined && ago <= item.outFrom && ago >= (item.outTo ?? 1)
		const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
		const expected = item.perDay * WEEKDAY[weekday] * (0.6 + random() * 0.8)
		const sold = Math.floor(expected) + (random() < expected % 1 ? 1 : 0)
		return { day, sold: soldOut ? 0 : sold, soldOut }
	})
}

// Builds the sample store for today and throws away what the last visitors did
// to it. Runs once a day: the lock makes a second visitor wait and then find
// the work done. Returns false when there was nothing to do.
export async function loadSample(
	db: Db,
	storeId: string,
	today: string,
): Promise<boolean> {
	return db.transaction(async (tx) => {
		const [store] = await tx
			.select()
			.from(stores)
			.where(eq(stores.id, storeId))
			.for("update")
		if (!store || store.sampleDay === today) return false

		if (store.sampleDay === null) {
			const [real] = await tx
				.select({ id: products.id })
				.from(products)
				.where(eq(products.storeId, storeId))
				.limit(1)
			const [shop] = await tx
				.select({ storeId: shopifyConnections.storeId })
				.from(shopifyConnections)
				.where(eq(shopifyConnections.storeId, storeId))
			if (real || shop) return false
		}

		await tx.delete(products).where(eq(products.storeId, storeId))
		const saved = await tx
			.insert(products)
			.values(
				SAMPLE.map((item) => ({
					storeId,
					sku: item.sku,
					title: item.title,
					leadTimeDays: item.leadTimeDays,
					packSize: item.packSize ?? 1,
					trackedSince: addDays(today, -(item.trackedDays ?? HISTORY_DAYS)),
					soldOutSince:
						item.daysOfStock === 0 ? addDays(today, -(item.outFrom ?? 0)) : null,
				})),
			)
			.returning({ id: products.id, sku: products.sku })
		const idOf = new Map(saved.map((product) => [product.sku, product.id]))
		const withId = SAMPLE.map((item) => ({ item, productId: idOf.get(item.sku) ?? "" }))

		await tx
			.insert(salesDaily)
			.values(
				withId.flatMap(({ item, productId }) =>
					salesOf(item, today).map((day) => ({ productId, ...day })),
				),
			)
		await tx.insert(stockLevels).values(
			withId.map(({ item, productId }) => ({
				productId,
				locationId: "main",
				available: Math.round(item.perDay * item.daysOfStock),
				reportedAt: new Date(),
			})),
		)
		await tx
			.insert(purchaseOrders)
			.values(
				withId.flatMap(({ item, productId }) =>
					item.ordered
						? [{ productId, quantity: item.ordered, status: "ordered" as const }]
						: [],
				),
			)
		await tx.update(stores).set({ sampleDay: today }).where(eq(stores.id, storeId))
		return true
	})
}
