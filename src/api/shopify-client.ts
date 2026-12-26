import { z } from "zod"

import { API_VERSION } from "@/lib/shopify"

export interface CatalogItem {
	itemId: string
	variantId: string | null
	sku: string
	title: string
	levels: { locationId: string; available: number }[]
}

type Fetch = typeof fetch

const lastPart = (gid: string) => gid.slice(gid.lastIndexOf("/") + 1)

const tokenReply = z.object({ access_token: z.string().min(1) })

export async function exchangeCode(
	input: { shop: string; code: string; clientId: string; clientSecret: string },
	request: Fetch = fetch,
): Promise<string> {
	const reply = await request(`https://${input.shop}/admin/oauth/access_token`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			client_id: input.clientId,
			client_secret: input.clientSecret,
			code: input.code,
		}),
		cache: "no-store",
	})
	if (!reply.ok) throw new Error(`Shopify refused the code (${reply.status})`)
	return tokenReply.parse(await reply.json()).access_token
}

const CATALOG_QUERY = `#graphql
	query Catalog($after: String) {
		inventoryItems(first: 50, after: $after) {
			nodes {
				id
				sku
				tracked
				variants(first: 1) { nodes { id title product { title } } }
				inventoryLevels(first: 20) {
					nodes { location { id } quantities(names: ["available"]) { quantity } }
				}
			}
			pageInfo { hasNextPage endCursor }
		}
	}
`

const catalogReply = z.object({
	data: z.object({
		inventoryItems: z.object({
			nodes: z.array(
				z.object({
					id: z.string(),
					sku: z.string().nullish(),
					tracked: z.boolean(),
					variants: z.object({
						nodes: z.array(
							z.object({
								id: z.string(),
								title: z.string(),
								product: z.object({ title: z.string() }),
							}),
						),
					}),
					inventoryLevels: z.object({
						nodes: z.array(
							z.object({
								location: z.object({ id: z.string() }),
								quantities: z.array(z.object({ quantity: z.number() })),
							}),
						),
					}),
				}),
			),
			pageInfo: z.object({
				hasNextPage: z.boolean(),
				endCursor: z.string().nullable(),
			}),
		}),
	}),
})

type CatalogPage = z.infer<typeof catalogReply>["data"]["inventoryItems"]

export async function fetchCatalog(
	input: { shop: string; token: string },
	request: Fetch = fetch,
): Promise<CatalogItem[]> {
	const items: CatalogItem[] = []
	let after: string | null = null
	do {
		const reply: Response = await request(
			`https://${input.shop}/admin/api/${API_VERSION}/graphql.json`,
			{
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"X-Shopify-Access-Token": input.token,
				},
				body: JSON.stringify({ query: CATALOG_QUERY, variables: { after } }),
				cache: "no-store",
			},
		)
		if (!reply.ok) throw new Error(`Shopify refused the catalog (${reply.status})`)
		const page: CatalogPage = catalogReply.parse(await reply.json()).data.inventoryItems

		for (const node of page.nodes) {
			if (!node.tracked) continue
			const itemId = lastPart(node.id)
			const variant = node.variants.nodes[0]
			const option = variant && variant.title !== "Default Title" ? variant.title : null
			items.push({
				itemId,
				variantId: variant ? lastPart(variant.id) : null,
				sku: node.sku?.trim() || `item-${itemId}`,
				title: [variant?.product.title ?? "Sem nome", option].filter(Boolean).join(", "),
				levels: node.inventoryLevels.nodes.map((level) => ({
					locationId: lastPart(level.location.id),
					available: level.quantities[0]?.quantity ?? 0,
				})),
			})
		}
		after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null
	} while (after)
	return items
}
