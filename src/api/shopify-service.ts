import { and, eq, inArray, lt, sql } from "drizzle-orm"
import { z } from "zod"

import type { Db, Tx } from "./db"
import type { CatalogItem } from "./shopify-client"
import {
	products,
	salesDaily,
	shopifyConnections,
	stockLevels,
	stores,
	webhookDeliveries,
} from "./db/schema"
import { type Store, noteStockChange } from "./stock-service"

import { dayIn } from "@/lib/dates"

export type ConnectResult = "connected" | "shop-taken" | "store-in-use"

export async function connectShop(
	db: Db,
	store: Store,
	shop: string,
	encryptedToken: string,
): Promise<ConnectResult> {
	return db.transaction(async (tx) => {
		const [locked] = await tx
			.select()
			.from(stores)
			.where(eq(stores.id, store.id))
			.for("update")
		const [taken] = await tx
			.select({ storeId: shopifyConnections.storeId })
			.from(shopifyConnections)
			.where(eq(shopifyConnections.shop, shop))
		if (taken && taken.storeId !== store.id) return "shop-taken"

		const [current] = await tx
			.select({ shop: shopifyConnections.shop })
			.from(shopifyConnections)
			.where(eq(shopifyConnections.storeId, store.id))
		if (current && current.shop !== shop) return "store-in-use"

		// The sample gives way to the real shop. Mixing the two would forecast
		// products that do not exist.
		if (locked.sampleDay) {
			await tx.delete(products).where(eq(products.storeId, store.id))
			await tx.update(stores).set({ sampleDay: null }).where(eq(stores.id, store.id))
		}
		await tx
			.insert(shopifyConnections)
			.values({ storeId: store.id, shop, encryptedToken })
			.onConflictDoUpdate({
				target: shopifyConnections.storeId,
				set: { encryptedToken, connectedAt: new Date() },
			})
		return "connected"
	})
}

async function setLevel(
	tx: Tx,
	level: { productId: string; locationId: string; available: number; reportedAt: Date },
): Promise<void> {
	// Deliveries arrive out of order. An older number never replaces a newer one.
	await tx
		.insert(stockLevels)
		.values(level)
		.onConflictDoUpdate({
			target: [stockLevels.productId, stockLevels.locationId],
			set: { available: level.available, reportedAt: level.reportedAt },
			setWhere: lt(stockLevels.reportedAt, level.reportedAt),
		})
}

// Reading the shop again refreshes names and levels and leaves alone the lead
// time and the safety stock that the person typed.
export async function saveCatalog(
	db: Db,
	store: Store,
	items: CatalogItem[],
	readAt = new Date(),
): Promise<void> {
	const today = dayIn(store.timeZone, readAt)
	for (const item of items) {
		await db.transaction(async (tx) => {
			const [product] = await tx
				.insert(products)
				.values({
					storeId: store.id,
					sku: item.sku,
					title: item.title,
					shopifyItemId: item.itemId,
					shopifyVariantId: item.variantId,
					trackedSince: today,
				})
				.onConflictDoUpdate({
					target: [products.storeId, products.shopifyItemId],
					set: { sku: item.sku, title: item.title, shopifyVariantId: item.variantId },
				})
				.returning({ id: products.id })
			for (const level of item.levels) {
				await setLevel(tx, { productId: product.id, ...level, reportedAt: readAt })
			}
			await noteStockChange(tx, product.id, today)
		})
	}
}

const levelPayload = z.object({
	inventory_item_id: z.number(),
	location_id: z.number(),
	available: z.number().int().nullable(),
	updated_at: z.string(),
})

const orderPayload = z.object({
	created_at: z.string(),
	test: z.boolean().optional(),
	line_items: z.array(
		z.object({
			variant_id: z.number().nullable(),
			quantity: z.number().int().nonnegative(),
		}),
	),
})

async function applyLevel(tx: Tx, store: Store, body: unknown): Promise<void> {
	const level = levelPayload.parse(body)
	const [product] = await tx
		.select({ id: products.id })
		.from(products)
		.where(
			and(
				eq(products.storeId, store.id),
				eq(products.shopifyItemId, String(level.inventory_item_id)),
			),
		)
	if (!product) return

	const reportedAt = new Date(level.updated_at)
	await setLevel(tx, {
		productId: product.id,
		locationId: String(level.location_id),
		available: level.available ?? 0,
		reportedAt,
	})
	await noteStockChange(tx, product.id, dayIn(store.timeZone, reportedAt))
}

async function applyOrder(tx: Tx, store: Store, body: unknown): Promise<void> {
	const order = orderPayload.parse(body)
	if (order.test) return

	// The same variant can come in two lines, one with a discount and one without.
	const sold = new Map<string, number>()
	for (const line of order.line_items) {
		if (line.variant_id === null || line.quantity === 0) continue
		const variant = String(line.variant_id)
		sold.set(variant, (sold.get(variant) ?? 0) + line.quantity)
	}
	if (sold.size === 0) return

	const found = await tx
		.select({ id: products.id, variantId: products.shopifyVariantId })
		.from(products)
		.where(
			and(
				eq(products.storeId, store.id),
				inArray(products.shopifyVariantId, [...sold.keys()]),
			),
		)
		.orderBy(products.id)
	if (found.length === 0) return

	await tx
		.insert(salesDaily)
		.values(
			found.map((product) => ({
				productId: product.id,
				day: dayIn(store.timeZone, new Date(order.created_at)),
				sold: sold.get(product.variantId ?? "") ?? 0,
			})),
		)
		.onConflictDoUpdate({
			target: [salesDaily.productId, salesDaily.day],
			set: { sold: sql`${salesDaily.sold} + excluded.sold` },
		})
}

export type DeliveryResult = "applied" | "duplicate" | "ignored"

// Shopify repeats a delivery until it gets an answer. The id is saved in the
// same transaction as the change: a repeat finds it, and a failure undoes both,
// so the next attempt still works.
export async function applyDelivery(
	db: Db,
	delivery: { id: string; topic: string; shop: string; body: unknown },
): Promise<DeliveryResult> {
	return db.transaction(async (tx) => {
		const [row] = await tx
			.select({ store: stores })
			.from(shopifyConnections)
			.innerJoin(stores, eq(stores.id, shopifyConnections.storeId))
			.where(eq(shopifyConnections.shop, delivery.shop))
		if (!row) return "ignored"

		const fresh = await tx
			.insert(webhookDeliveries)
			.values({ id: delivery.id })
			.onConflictDoNothing()
			.returning({ id: webhookDeliveries.id })
		if (fresh.length === 0) return "duplicate"

		if (delivery.topic === "inventory_levels/update") {
			await applyLevel(tx, row.store, delivery.body)
		} else if (delivery.topic === "orders/create") {
			await applyOrder(tx, row.store, delivery.body)
		} else {
			return "ignored"
		}
		return "applied"
	})
}
