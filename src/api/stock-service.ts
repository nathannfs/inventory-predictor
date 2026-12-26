import { and, asc, desc, eq, gte, inArray, sql, sum } from "drizzle-orm"

import type { Db, Tx } from "./db"
import { products, purchaseOrders, salesDaily, stockLevels, stores } from "./db/schema"

import { addDays, dayIn, daysBetween } from "@/lib/dates"
import {
	BACKTEST_DAYS,
	type Backtest,
	type Day,
	type Plan,
	type Rules,
	WINDOW_DAYS,
	backtest,
	forecastError,
	planFor,
} from "@/lib/forecast"

const HISTORY_DAYS = WINDOW_DAYS + BACKTEST_DAYS

type Product = typeof products.$inferSelect
export type Store = typeof stores.$inferSelect
export type OrderStatus = (typeof purchaseOrders.$inferSelect)["status"]

export interface ProductPlan extends Plan {
	id: string
	sku: string
	title: string
	onHand: number
	incoming: number
	draft: number | null
	rules: Rules
	backtest: Backtest | null
}

export interface ProductDetail extends ProductPlan {
	days: Day[]
}

export interface Overview {
	products: ProductPlan[]
	error: number | null
}

export async function storeOf(db: Db, ownerId: string): Promise<Store> {
	await db.insert(stores).values({ ownerId }).onConflictDoNothing()
	const [store] = await db.select().from(stores).where(eq(stores.ownerId, ownerId))
	return store
}

function seriesFor(
	product: Product,
	rows: Map<string, { sold: number; soldOut: boolean }>,
	first: string,
	last: string,
): Day[] {
	const start = product.trackedSince > first ? product.trackedSince : first
	return daysBetween(start, last).map((day) => {
		const row = rows.get(day)
		const stillOut = product.soldOutSince !== null && day >= product.soldOutSince
		return { day, sold: row?.sold ?? 0, soldOut: (row?.soldOut ?? false) || stillOut }
	})
}

async function detailsOf(
	db: Db,
	store: Store,
	now: Date,
	productId?: string,
): Promise<ProductDetail[]> {
	const list = await db
		.select()
		.from(products)
		.where(
			and(
				eq(products.storeId, store.id),
				productId ? eq(products.id, productId) : undefined,
			),
		)
	if (list.length === 0) return []

	const ids = list.map((product) => product.id)
	// Today is still being sold, so counting it would pull every average down.
	const last = addDays(dayIn(store.timeZone, now), -1)
	const first = addDays(last, 1 - HISTORY_DAYS)

	const [levels, orders, sales] = await Promise.all([
		db
			.select({ id: stockLevels.productId, total: sum(stockLevels.available) })
			.from(stockLevels)
			.where(inArray(stockLevels.productId, ids))
			.groupBy(stockLevels.productId),
		db
			.select({
				id: purchaseOrders.productId,
				status: purchaseOrders.status,
				total: sum(purchaseOrders.quantity),
			})
			.from(purchaseOrders)
			.where(
				and(
					inArray(purchaseOrders.productId, ids),
					inArray(purchaseOrders.status, ["draft", "ordered"]),
				),
			)
			.groupBy(purchaseOrders.productId, purchaseOrders.status),
		db
			.select()
			.from(salesDaily)
			.where(and(inArray(salesDaily.productId, ids), gte(salesDaily.day, first))),
	])

	const onHand = new Map(levels.map((row) => [row.id, Number(row.total)]))
	const ordered = new Map<string, number>()
	const drafts = new Map<string, number>()
	for (const row of orders) {
		;(row.status === "draft" ? drafts : ordered).set(row.id, Number(row.total))
	}
	const history = new Map<string, Map<string, { sold: number; soldOut: boolean }>>()
	for (const row of sales) {
		const days = history.get(row.productId) ?? new Map()
		days.set(row.day, row)
		history.set(row.productId, days)
	}

	return list.map((product) => {
		const days = seriesFor(product, history.get(product.id) ?? new Map(), first, last)
		const stock = onHand.get(product.id) ?? 0
		const incoming = ordered.get(product.id) ?? 0
		const rules: Rules = {
			leadTimeDays: product.leadTimeDays,
			coverageDays: product.coverageDays,
			safetyStock: product.safetyStock,
			packSize: product.packSize,
		}
		return {
			...planFor({ days, onHand: stock, incoming, rules }),
			id: product.id,
			sku: product.sku,
			title: product.title,
			onHand: stock,
			incoming,
			draft: drafts.get(product.id) ?? null,
			rules,
			backtest: backtest(days),
			days,
		}
	})
}

const URGENCY = { out: 0, order: 1, incoming: 2, ok: 3, idle: 4 } as const

export async function overview(
	db: Db,
	store: Store,
	now = new Date(),
): Promise<Overview> {
	const details = await detailsOf(db, store, now)
	const list = details
		.map(({ days: _days, ...plan }) => plan)
		.sort(
			(a, b) =>
				URGENCY[a.status] - URGENCY[b.status] ||
				(a.daysLeft ?? Number.POSITIVE_INFINITY) -
					(b.daysLeft ?? Number.POSITIVE_INFINITY) ||
				a.title.localeCompare(b.title),
		)
	return { products: list, error: forecastError(list.map((plan) => plan.backtest)) }
}

export async function findProduct(
	db: Db,
	store: Store,
	productId: string,
	now = new Date(),
): Promise<ProductDetail | null> {
	const [found] = await detailsOf(db, store, now, productId)
	return found ?? null
}

export async function updateRules(
	db: Db,
	store: Store,
	productId: string,
	rules: Rules,
): Promise<boolean> {
	const updated = await db
		.update(products)
		.set({
			leadTimeDays: rules.leadTimeDays,
			coverageDays: rules.coverageDays,
			safetyStock: rules.safetyStock,
			packSize: rules.packSize,
		})
		.where(and(eq(products.id, productId), eq(products.storeId, store.id)))
		.returning({ id: products.id })
	return updated.length > 0
}

// Two clicks, or two people, end up editing the same draft. The unique index on
// drafts is what guarantees it, not a check before the insert.
export async function saveDraft(
	db: Db,
	store: Store,
	productId: string,
	quantity: number,
): Promise<boolean> {
	const [owned] = await db
		.select({ id: products.id })
		.from(products)
		.where(and(eq(products.id, productId), eq(products.storeId, store.id)))
	if (!owned) return false

	await db
		.insert(purchaseOrders)
		.values({ productId, quantity })
		.onConflictDoUpdate({
			target: purchaseOrders.productId,
			targetWhere: sql`${purchaseOrders.status} = 'draft'`,
			set: { quantity, updatedAt: new Date() },
		})
	return true
}

const NEXT = {
	order: { from: ["draft"], to: "ordered" },
	receive: { from: ["ordered"], to: "received" },
	cancel: { from: ["draft", "ordered"], to: "canceled" },
} as const satisfies Record<string, { from: OrderStatus[]; to: OrderStatus }>

export type OrderStep = keyof typeof NEXT

export async function moveOrder(
	db: Db,
	store: Store,
	orderId: string,
	step: OrderStep,
	now = new Date(),
): Promise<boolean> {
	return db.transaction(async (tx) => {
		const mine = tx
			.select({ id: products.id })
			.from(products)
			.where(eq(products.storeId, store.id))
		// The current status is part of the update, so receiving the same order
		// twice changes nothing the second time.
		const [order] = await tx
			.update(purchaseOrders)
			.set({ status: NEXT[step].to, updatedAt: now })
			.where(
				and(
					eq(purchaseOrders.id, orderId),
					inArray(purchaseOrders.status, [...NEXT[step].from]),
					inArray(purchaseOrders.productId, mine),
				),
			)
			.returning()
		if (!order) return false
		if (step !== "receive") return true

		const [product] = await tx
			.select()
			.from(products)
			.where(eq(products.id, order.productId))
		// Shopify reports the new level by itself. Adding here would count it twice.
		if (product.shopifyItemId) return true

		await tx
			.insert(stockLevels)
			.values({
				productId: product.id,
				locationId: "main",
				available: order.quantity,
				reportedAt: now,
			})
			.onConflictDoUpdate({
				target: [stockLevels.productId, stockLevels.locationId],
				set: {
					available: sql`${stockLevels.available} + ${order.quantity}`,
					reportedAt: now,
				},
			})
		await noteStockChange(tx, product.id, dayIn(store.timeZone, now))
		return true
	})
}

// Remembers when the shelf went empty and, once it fills up again, marks every
// day in between so the forecast can skip them.
export async function noteStockChange(
	tx: Tx,
	productId: string,
	today: string,
): Promise<void> {
	const [product] = await tx
		.select()
		.from(products)
		.where(eq(products.id, productId))
		.for("update")
	const [level] = await tx
		.select({ total: sum(stockLevels.available) })
		.from(stockLevels)
		.where(eq(stockLevels.productId, productId))
	const empty = Number(level?.total ?? 0) <= 0

	if (empty && !product.soldOutSince) {
		await tx
			.update(products)
			.set({ soldOutSince: today })
			.where(eq(products.id, productId))
	}
	if (!empty && product.soldOutSince) {
		await tx
			.insert(salesDaily)
			.values(
				daysBetween(product.soldOutSince, today).map((day) => ({
					productId,
					day,
					soldOut: true,
				})),
			)
			.onConflictDoUpdate({
				target: [salesDaily.productId, salesDaily.day],
				set: { soldOut: true },
			})
		await tx
			.update(products)
			.set({ soldOutSince: null })
			.where(eq(products.id, productId))
	}
}

export interface OrderRow {
	id: string
	productId: string
	title: string
	sku: string
	quantity: number
	status: OrderStatus
	updatedAt: Date
}

export async function listOrders(db: Db, store: Store, limit = 100): Promise<OrderRow[]> {
	return db
		.select({
			id: purchaseOrders.id,
			productId: products.id,
			title: products.title,
			sku: products.sku,
			quantity: purchaseOrders.quantity,
			status: purchaseOrders.status,
			updatedAt: purchaseOrders.updatedAt,
		})
		.from(purchaseOrders)
		.innerJoin(products, eq(products.id, purchaseOrders.productId))
		.where(eq(products.storeId, store.id))
		.orderBy(asc(purchaseOrders.status), desc(purchaseOrders.updatedAt))
		.limit(limit)
}
