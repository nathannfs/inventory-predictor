import { createHmac, randomUUID } from "node:crypto"

import { eq, sql } from "drizzle-orm"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { db } from "@/api/db"
import {
	products,
	purchaseOrders,
	salesDaily,
	shopifyConnections,
	stockLevels,
	users,
} from "@/api/db/schema"
import { loadSample } from "@/api/sample"
import { applyDelivery, connectShop, saveCatalog } from "@/api/shopify-service"
import * as stock from "@/api/stock-service"
import { POST } from "@/app/api/shopify/webhooks/route"

const NOW = new Date("2026-05-20T15:00:00Z")
const TODAY = "2026-05-20"

async function newStore() {
	const id = randomUUID()
	await db.insert(users).values({ id, name: "Teste", email: `${id}@example.com` })
	return stock.storeOf(db, id)
}

async function newShop() {
	const store = await newStore()
	const shop = `s-${randomUUID()}.myshopify.com`
	await connectShop(db, store, shop, "sealed")
	await saveCatalog(
		db,
		store,
		[
			{
				itemId: "1",
				variantId: "10",
				sku: "CAM",
				title: "Camisa",
				levels: [{ locationId: "7", available: 20 }],
			},
		],
		new Date("2026-05-01T12:00:00Z"),
	)
	const [product] = await db.select().from(products).where(eq(products.storeId, store.id))
	return { store, shop, product }
}

const levelAt = (available: number, updated_at: string) => ({
	inventory_item_id: 1,
	location_id: 7,
	available,
	updated_at,
})
const onHand = async (productId: string) =>
	(
		await db.select().from(stockLevels).where(eq(stockLevels.productId, productId))
	).reduce((sum, level) => sum + level.available, 0)

beforeAll(async () => {
	await db.execute(sql`drop schema public cascade`)
	await db.execute(sql`drop schema if exists drizzle cascade`)
	await db.execute(sql`create schema public`)
	await migrate(db, { migrationsFolder: "./src/api/db/migrations" })
})
afterAll(() => db.$client.end())

describe("store", () => {
	it("is created once, even with two tabs open", async () => {
		const id = randomUUID()
		await db.insert(users).values({ id, name: "Teste", email: `${id}@example.com` })
		const found = await Promise.all([stock.storeOf(db, id), stock.storeOf(db, id)])
		expect(found[0].id).toBe(found[1].id)
	})

	it("never shows or changes what belongs to somebody else", async () => {
		const mine = await newStore()
		const other = await newStore()
		await loadSample(db, mine.id, TODAY)
		const [product] = (await stock.overview(db, mine, NOW)).products
		await stock.saveDraft(db, mine, product.id, 5)
		const draft = (await stock.listOrders(db, mine)).find((row) => row.status === "draft")

		expect((await stock.overview(db, other, NOW)).products).toEqual([])
		expect(await stock.findProduct(db, other, product.id, NOW)).toBeNull()
		expect(await stock.saveDraft(db, other, product.id, 999)).toBe(false)
		expect(await stock.updateRules(db, other, product.id, product.rules)).toBe(false)
		expect(await stock.moveOrder(db, other, draft?.id ?? "", "cancel")).toBe(false)
		expect(await stock.listOrders(db, other)).toEqual([])
	})
})

describe("sample", () => {
	it("is built once a day and forgets what visitors did", async () => {
		const store = await newStore()
		const runs = await Promise.all([
			loadSample(db, store.id, TODAY),
			loadSample(db, store.id, TODAY),
		])
		expect(runs.sort()).toEqual([false, true])

		const { products: list, error } = await stock.overview(db, store, NOW)
		expect(list).toHaveLength(12)
		expect(new Set(list.map((plan) => plan.status))).toEqual(
			new Set(["out", "order", "incoming", "ok"]),
		)
		expect(error).toBeGreaterThan(0)
		expect(error).toBeLessThan(0.3)

		await stock.saveDraft(db, store, list[0].id, 7)
		expect(await loadSample(db, store.id, "2026-05-21")).toBe(true)
		const orders = await stock.listOrders(db, store)
		expect(orders.map((order) => order.status)).toEqual(["ordered"])
	})

	it("never replaces a real shop", async () => {
		const { store } = await newShop()
		expect(await loadSample(db, store.id, TODAY)).toBe(false)
		expect(await db.$count(products, eq(products.storeId, store.id))).toBe(1)
	})
})

describe("orders", () => {
	it("keeps one draft per product under simultaneous clicks", async () => {
		const store = await newStore()
		await loadSample(db, store.id, TODAY)
		const [product] = (await stock.overview(db, store, NOW)).products
		await Promise.all(
			Array.from({ length: 8 }, () => stock.saveDraft(db, store, product.id, 12)),
		)
		const drafts = await db.$count(
			purchaseOrders,
			sql`${purchaseOrders.productId} = ${product.id} and status = 'draft'`,
		)
		expect(drafts).toBe(1)
	})

	it("enters the stock once, however many times it is received", async () => {
		const store = await newStore()
		await loadSample(db, store.id, TODAY)
		const plan = (await stock.overview(db, store, NOW)).products.find(
			(item) => item.status === "out",
		)
		if (!plan) throw new Error("the sample has no sold-out product")
		await stock.saveDraft(db, store, plan.id, 40)
		const [draft] = await stock.listOrders(db, store)

		expect(await stock.moveOrder(db, store, draft.id, "receive", NOW)).toBe(false)
		expect(await stock.moveOrder(db, store, draft.id, "order", NOW)).toBe(true)
		const waiting = await stock.findProduct(db, store, plan.id, NOW)
		expect(waiting?.incoming).toBe(40)

		const received = await Promise.all(
			Array.from({ length: 4 }, () =>
				stock.moveOrder(db, store, draft.id, "receive", NOW),
			),
		)
		expect(received.filter(Boolean)).toHaveLength(1)
		const after = await stock.findProduct(db, store, plan.id, NOW)
		expect(after).toMatchObject({ onHand: 40, incoming: 0 })
		// The empty days stay marked after the shelf fills up again.
		expect(after?.days.at(-1)?.soldOut).toBe(true)
		expect(after?.perDay).toBeCloseTo(plan.perDay)
	})
})

describe("shopify deliveries", () => {
	const deliver = (shop: string, topic: string, body: unknown, id = randomUUID()) =>
		applyDelivery(db, { id, topic, shop, body })

	it("updates the level and leaves name, SKU and rules alone", async () => {
		const { store, shop, product } = await newShop()
		await stock.updateRules(db, store, product.id, {
			leadTimeDays: 33,
			coverageDays: 30,
			safetyStock: 4,
			packSize: 2,
		})
		await deliver(shop, "inventory_levels/update", levelAt(9, "2026-05-10T10:00:00Z"))
		await saveCatalog(db, store, [
			{ itemId: "1", variantId: "10", sku: "CAM", title: "Camisa nova", levels: [] },
		])
		const found = await stock.findProduct(db, store, product.id, NOW)
		expect(found).toMatchObject({ sku: "CAM", title: "Camisa nova", onHand: 9 })
		expect(found?.rules).toMatchObject({ leadTimeDays: 33, safetyStock: 4 })
	})

	it("ignores a level older than the one it has", async () => {
		const { shop, product } = await newShop()
		await deliver(shop, "inventory_levels/update", levelAt(5, "2026-05-10T10:00:00Z"))
		await deliver(shop, "inventory_levels/update", levelAt(18, "2026-05-10T09:00:00Z"))
		expect(await onHand(product.id)).toBe(5)
	})

	it("counts a repeated order once and adds up its lines", async () => {
		const { shop, product } = await newShop()
		const order = {
			created_at: "2026-05-11T01:30:00Z",
			line_items: [
				{ variant_id: 10, quantity: 2 },
				{ variant_id: 10, quantity: 1 },
				{ variant_id: null, quantity: 5 },
			],
		}
		const id = randomUUID()
		const results = await Promise.all(
			Array.from({ length: 5 }, () => deliver(shop, "orders/create", order, id)),
		)
		expect(results.filter((result) => result === "applied")).toHaveLength(1)

		await deliver(shop, "orders/create", { ...order, test: true })
		const rows = await db
			.select()
			.from(salesDaily)
			.where(eq(salesDaily.productId, product.id))
		// 01:30 UTC is still the evening of the 10th in Brazil.
		expect(rows).toEqual([
			{ productId: product.id, day: "2026-05-10", sold: 3, soldOut: false },
		])
	})

	it("accepts the same delivery again after a failure", async () => {
		const { shop, product } = await newShop()
		const id = randomUUID()
		const broken = { inventory_item_id: 1 }
		await expect(deliver(shop, "inventory_levels/update", broken, id)).rejects.toThrow()
		const good = levelAt(3, "2026-05-12T10:00:00Z")
		expect(await deliver(shop, "inventory_levels/update", good, id)).toBe("applied")
		expect(await onHand(product.id)).toBe(3)
	})

	it("marks every day the shelf stayed empty", async () => {
		const { store, shop, product } = await newShop()
		await deliver(shop, "inventory_levels/update", levelAt(0, "2026-05-10T15:00:00Z"))
		const during = await stock.findProduct(db, store, product.id, NOW)
		expect(during?.days.filter((day) => day.soldOut)).toHaveLength(10)

		await deliver(shop, "inventory_levels/update", levelAt(30, "2026-05-13T15:00:00Z"))
		const after = await stock.findProduct(db, store, product.id, NOW)
		expect(after?.days.filter((day) => day.soldOut).map((day) => day.day)).toEqual([
			"2026-05-10",
			"2026-05-11",
			"2026-05-12",
			"2026-05-13",
		])
	})

	it("does not let a second account take a connected shop", async () => {
		const { shop, store } = await newShop()
		expect(await connectShop(db, await newStore(), shop, "stolen")).toBe("shop-taken")
		const [connection] = await db
			.select()
			.from(shopifyConnections)
			.where(eq(shopifyConnections.shop, shop))
		expect(connection).toMatchObject({ storeId: store.id, encryptedToken: "sealed" })
	})
})

describe("webhook address", () => {
	const send = (body: string, shop: string, secret: string) =>
		POST(
			new Request("http://localhost/api/shopify/webhooks", {
				method: "POST",
				body,
				headers: {
					"x-shopify-hmac-sha256": createHmac("sha256", secret)
						.update(body)
						.digest("base64"),
					"x-shopify-webhook-id": randomUUID(),
					"x-shopify-topic": "inventory_levels/update",
					"x-shopify-shop-domain": shop,
				},
			}),
		)

	it("changes nothing without the right signature", async () => {
		const { shop, product } = await newShop()
		const body = JSON.stringify(levelAt(1, "2026-05-15T10:00:00Z"))
		expect((await send(body, shop, "wrong")).status).toBe(401)
		expect(await onHand(product.id)).toBe(20)
		expect((await send(body, shop, "test-secret")).status).toBe(200)
		expect(await onHand(product.id)).toBe(1)
		expect((await send("{", shop, "test-secret")).status).toBe(422)
	})
})
