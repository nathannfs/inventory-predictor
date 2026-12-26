import { type NextRequest, NextResponse } from "next/server"

import { db } from "@/api/db"
import { env, shopifyEnabled } from "@/api/env"
import { currentStore } from "@/api/session"
import { exchangeCode, fetchCatalog } from "@/api/shopify-client"
import { connectShop, saveCatalog } from "@/api/shopify-service"
import { sameText, sealToken, shopDomain, validCallback } from "@/lib/shopify"

export async function GET(request: NextRequest) {
	const { store } = await currentStore()
	const query = request.nextUrl.searchParams
	const finish = (result: string) => {
		const settings = new URL("/dashboard/settings", env.BETTER_AUTH_URL)
		settings.searchParams.set("shopify", result)
		const answer = NextResponse.redirect(settings)
		answer.cookies.delete({ name: "shopify_state", path: "/api/shopify" })
		return answer
	}
	if (!shopifyEnabled) return finish("off")

	// The state proves this browser started the connection. The store comes from
	// the session: nothing in the URL can point the shop at somebody else's.
	const expected = request.cookies.get("shopify_state")?.value ?? ""
	const shop = shopDomain(query.get("shop"))
	const code = query.get("code")
	const trusted =
		expected !== "" &&
		sameText(expected, query.get("state") ?? "") &&
		validCallback(query, env.SHOPIFY_CLIENT_SECRET)
	if (!shop || !code || !trusted) return finish("refused")

	try {
		const token = await exchangeCode({
			shop,
			code,
			clientId: env.SHOPIFY_CLIENT_ID,
			clientSecret: env.SHOPIFY_CLIENT_SECRET,
		})
		const result = await connectShop(
			db,
			store,
			shop,
			sealToken(token, env.BETTER_AUTH_SECRET),
		)
		if (result !== "connected") return finish(result)
		await saveCatalog(db, store, await fetchCatalog({ shop, token }))
		return finish("connected")
	} catch (error) {
		console.error("shopify connection failed", error)
		return finish("failed")
	}
}
