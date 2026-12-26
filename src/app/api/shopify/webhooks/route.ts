import { z } from "zod"

import { db } from "@/api/db"
import { env, shopifyEnabled } from "@/api/env"
import { applyDelivery } from "@/api/shopify-service"
import { shopDomain, validWebhook } from "@/lib/shopify"

export async function POST(request: Request) {
	if (!shopifyEnabled) return new Response(null, { status: 404 })

	const body = await request.text()
	const signature = request.headers.get("x-shopify-hmac-sha256")
	if (!validWebhook(body, signature, env.SHOPIFY_CLIENT_SECRET)) {
		return new Response(null, { status: 401 })
	}

	const id = request.headers.get("x-shopify-webhook-id")
	const topic = request.headers.get("x-shopify-topic")
	const shop = shopDomain(request.headers.get("x-shopify-shop-domain"))
	if (!id || !topic || !shop) return new Response(null, { status: 400 })

	try {
		const result = await applyDelivery(db, { id, topic, shop, body: JSON.parse(body) })
		return Response.json({ result })
	} catch (error) {
		// Repeating a payload we cannot read never helps. Anything else may be a
		// passing problem, and the 500 asks Shopify to try again.
		if (error instanceof z.ZodError || error instanceof SyntaxError) {
			console.error("unreadable webhook", topic)
			return new Response(null, { status: 422 })
		}
		console.error("webhook failed", topic, error)
		return new Response(null, { status: 500 })
	}
}
