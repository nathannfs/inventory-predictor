import { createHmac } from "node:crypto"

import { describe, expect, it } from "vitest"

import { fetchCatalog } from "@/api/shopify-client"
import {
	openToken,
	sealToken,
	shopDomain,
	validCallback,
	validWebhook,
} from "@/lib/shopify"

const SECRET = "test-secret"

describe("shop name", () => {
	it("accepts only a myshopify address", () => {
		expect(shopDomain(" Minha-Loja ")).toBe("minha-loja.myshopify.com")
		expect(shopDomain("minha-loja.myshopify.com")).toBe("minha-loja.myshopify.com")
		for (const bad of [
			"",
			null,
			"evil.com/x",
			"a.b",
			"x.myshopify.com.evil.com",
			"a@b",
		]) {
			expect(shopDomain(bad)).toBeNull()
		}
	})
})

describe("signatures", () => {
	const now = new Date("2026-05-10T12:00:00Z")
	const signed = (fields: Record<string, string>) => {
		const query = new URLSearchParams(fields)
		query.sort()
		const hmac = createHmac("sha256", SECRET).update(query.toString()).digest("hex")
		return new URLSearchParams({ ...fields, hmac })
	}
	const fields = {
		shop: "loja.myshopify.com",
		code: "abc",
		state: "xyz",
		timestamp: String(now.getTime() / 1000 - 10),
	}

	it("accepts a fresh callback and refuses a changed or old one", () => {
		expect(validCallback(signed(fields), SECRET, now)).toBe(true)

		const changed = signed(fields)
		changed.set("shop", "outra.myshopify.com")
		expect(validCallback(changed, SECRET, now)).toBe(false)

		const old = signed({ ...fields, timestamp: String(now.getTime() / 1000 - 600) })
		expect(validCallback(old, SECRET, now)).toBe(false)
		expect(validCallback(new URLSearchParams(fields), SECRET, now)).toBe(false)
		const { timestamp: _timestamp, ...undated } = fields
		expect(validCallback(signed(undated), SECRET, now)).toBe(false)
	})

	it("checks the exact bytes of a webhook", () => {
		const body = '{"available": 3}'
		const signature = createHmac("sha256", SECRET).update(body).digest("base64")
		expect(validWebhook(body, signature, SECRET)).toBe(true)
		expect(validWebhook(`${body} `, signature, SECRET)).toBe(false)
		expect(validWebhook(body, null, SECRET)).toBe(false)
	})
})

describe("token", () => {
	it("comes back only with the right secret and untouched", () => {
		const sealed = sealToken("shpat_example", SECRET)
		expect(sealed).not.toContain("shpat")
		expect(openToken(sealed, SECRET)).toBe("shpat_example")
		expect(() => openToken(sealed, "another")).toThrow()
		const bytes = Buffer.from(sealed, "base64")
		bytes[bytes.length - 1] ^= 1
		expect(() => openToken(bytes.toString("base64"), SECRET)).toThrow()
	})
})

describe("catalog", () => {
	const node = (id: number, sku: string | null, tracked = true) => ({
		id: `gid://shopify/InventoryItem/${id}`,
		sku,
		tracked,
		variants: {
			nodes: [
				{
					id: `gid://shopify/ProductVariant/${id}0`,
					title: id === 1 ? "Default Title" : "Azul / M",
					product: { title: "Camisa" },
				},
			],
		},
		inventoryLevels: {
			nodes: [
				{ location: { id: "gid://shopify/Location/7" }, quantities: [{ quantity: 4 }] },
			],
		},
	})

	it("walks every page and skips what is not tracked", async () => {
		const pages = [
			{ nodes: [node(1, "CAM")], pageInfo: { hasNextPage: true, endCursor: "next" } },
			{
				nodes: [node(2, " "), node(3, "X", false)],
				pageInfo: { hasNextPage: false, endCursor: null },
			},
		]
		const cursors: unknown[] = []
		const request = (async (_url: string, init: RequestInit) => {
			cursors.push(JSON.parse(String(init.body)).variables.after)
			return Response.json({ data: { inventoryItems: pages[cursors.length - 1] } })
		}) as unknown as typeof fetch

		const items = await fetchCatalog({ shop: "loja.myshopify.com", token: "t" }, request)

		expect(cursors).toEqual([null, "next"])
		expect(items).toEqual([
			{
				itemId: "1",
				variantId: "10",
				sku: "CAM",
				title: "Camisa",
				levels: [{ locationId: "7", available: 4 }],
			},
			{
				itemId: "2",
				variantId: "20",
				sku: "item-2",
				title: "Camisa, Azul / M",
				levels: [{ locationId: "7", available: 4 }],
			},
		])
	})
})
