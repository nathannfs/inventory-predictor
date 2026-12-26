import { z } from "zod"

const optional = z.string().optional().default("")

const schema = z.object({
	DATABASE_URL: z.url(),
	BETTER_AUTH_SECRET: z.string().min(32),
	BETTER_AUTH_URL: z.url(),
	DEMO_MODE: optional.transform((value) => value === "true" || value === "1"),
	DEMO_EMAIL: optional,
	DEMO_PASSWORD: optional,
	SHOPIFY_CLIENT_ID: optional,
	SHOPIFY_CLIENT_SECRET: optional,
})

const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL

export const env = schema.parse({
	...process.env,
	BETTER_AUTH_URL:
		process.env.BETTER_AUTH_URL ?? (vercelUrl ? `https://${vercelUrl}` : undefined),
})

export const shopifyEnabled = Boolean(env.SHOPIFY_CLIENT_ID && env.SHOPIFY_CLIENT_SECRET)
