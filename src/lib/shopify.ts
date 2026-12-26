import {
	createCipheriv,
	createDecipheriv,
	createHmac,
	hkdfSync,
	randomBytes,
	timingSafeEqual,
} from "node:crypto"

export const API_VERSION = "2026-10"
export const SCOPES = "read_inventory,read_orders,read_products"
const CALLBACK_MAX_AGE_SECONDS = 90

// Only a myshopify.com name goes into a URL we call with credentials.
export function shopDomain(input: string | null): string | null {
	const text = (input ?? "").trim().toLowerCase()
	const domain = text.endsWith(".myshopify.com") ? text : `${text}.myshopify.com`
	return /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(domain) ? domain : null
}

export function sameText(a: string, b: string): boolean {
	const left = Buffer.from(a)
	const right = Buffer.from(b)
	return left.length === right.length && timingSafeEqual(left, right)
}

export function authorizeUrl(input: {
	shop: string
	clientId: string
	redirectUri: string
	state: string
}): string {
	const query = new URLSearchParams({
		client_id: input.clientId,
		scope: SCOPES,
		redirect_uri: input.redirectUri,
		state: input.state,
	})
	return `https://${input.shop}/admin/oauth/authorize?${query}`
}

export function validCallback(
	query: URLSearchParams,
	secret: string,
	now = new Date(),
): boolean {
	const signed = new URLSearchParams(query)
	const signature = signed.get("hmac")
	if (!signature) return false
	signed.delete("hmac")
	signed.sort()

	const digest = createHmac("sha256", secret).update(signed.toString()).digest("hex")
	const age = Math.abs(now.getTime() / 1000 - Number(query.get("timestamp")))
	return sameText(digest, signature) && age <= CALLBACK_MAX_AGE_SECONDS
}

export function validWebhook(
	body: string,
	signature: string | null,
	secret: string,
): boolean {
	if (!signature) return false
	return sameText(
		createHmac("sha256", secret).update(body, "utf8").digest("base64"),
		signature,
	)
}

const keyFrom = (secret: string) =>
	Buffer.from(hkdfSync("sha256", secret, "", "shopify-token", 32))

// A copy of the database alone must not be enough to read somebody's shop.
export function sealToken(token: string, secret: string): string {
	const iv = randomBytes(12)
	const cipher = createCipheriv("aes-256-gcm", keyFrom(secret), iv)
	const sealed = Buffer.concat([cipher.update(token, "utf8"), cipher.final()])
	return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString("base64")
}

export function openToken(sealed: string, secret: string): string {
	const bytes = Buffer.from(sealed, "base64")
	const decipher = createDecipheriv("aes-256-gcm", keyFrom(secret), bytes.subarray(0, 12))
	decipher.setAuthTag(bytes.subarray(12, 28))
	return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString(
		"utf8",
	)
}
