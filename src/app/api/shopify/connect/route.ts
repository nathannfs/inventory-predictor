import { randomBytes } from "node:crypto"

import { NextResponse } from "next/server"

import { env, shopifyEnabled } from "@/api/env"
import { currentStore } from "@/api/session"
import { authorizeUrl, shopDomain } from "@/lib/shopify"

export async function GET(request: Request) {
	const { user } = await currentStore()
	const settings = new URL("/dashboard/settings", env.BETTER_AUTH_URL)

	if (!shopifyEnabled || (env.DEMO_MODE && user.email === env.DEMO_EMAIL)) {
		settings.searchParams.set("shopify", "off")
		return NextResponse.redirect(settings)
	}
	const shop = shopDomain(new URL(request.url).searchParams.get("shop"))
	if (!shop) {
		settings.searchParams.set("shopify", "bad-name")
		return NextResponse.redirect(settings)
	}

	const state = randomBytes(24).toString("base64url")
	const answer = NextResponse.redirect(
		authorizeUrl({
			shop,
			clientId: env.SHOPIFY_CLIENT_ID,
			redirectUri: new URL("/api/shopify/callback", env.BETTER_AUTH_URL).toString(),
			state,
		}),
	)
	answer.cookies.set("shopify_state", state, {
		httpOnly: true,
		sameSite: "lax",
		secure: env.BETTER_AUTH_URL.startsWith("https://"),
		path: "/api/shopify",
		maxAge: 600,
	})
	return answer
}
