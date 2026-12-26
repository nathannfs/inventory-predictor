"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { z } from "zod"

import { auth } from "@/api/auth"
import { db } from "@/api/db"
import { env } from "@/api/env"
import { loadSample } from "@/api/sample"
import { currentStore } from "@/api/session"
import { moveOrder, saveDraft, storeOf, updateRules } from "@/api/stock-service"
import { dayIn } from "@/lib/dates"

export interface Result {
	ok: boolean
	message: string
}

const GONE: Result = { ok: false, message: "Isso não existe mais. Atualize a página." }
const INVALID: Result = { ok: false, message: "Confira os números e tente de novo." }

const id = z.uuid()
const quantity = z.number().int().min(1).max(100_000)
const rulesInput = z.object({
	leadTimeDays: z.number().int().min(0).max(365),
	coverageDays: z.number().int().min(1).max(365),
	safetyStock: z.number().int().min(0).max(100_000).nullable(),
	packSize: z.number().int().min(1).max(10_000),
})
const step = z.enum(["order", "receive", "cancel"])

const DONE = {
	order: "Pedido marcado como enviado ao fornecedor.",
	receive: "Recebido.",
	cancel: "Pedido cancelado.",
} as const

export async function saveDraftAction(
	productId: string,
	amount: number,
): Promise<Result> {
	const { store } = await currentStore()
	const input = z.tuple([id, quantity]).safeParse([productId, amount])
	if (!input.success) return INVALID
	if (!(await saveDraft(db, store, ...input.data))) return GONE
	revalidatePath("/dashboard", "layout")
	return { ok: true, message: "Pedido salvo. Ele está em Pedidos." }
}

export async function saveRulesAction(
	productId: string,
	rules: z.input<typeof rulesInput>,
): Promise<Result> {
	const { store } = await currentStore()
	const input = z.tuple([id, rulesInput]).safeParse([productId, rules])
	if (!input.success) return INVALID
	if (!(await updateRules(db, store, ...input.data))) return GONE
	revalidatePath("/dashboard", "layout")
	return { ok: true, message: "Regras salvas e conta refeita." }
}

export async function moveOrderAction(orderId: string, to: string): Promise<Result> {
	const { store } = await currentStore()
	const input = z.tuple([id, step]).safeParse([orderId, to])
	if (!input.success) return INVALID
	if (!(await moveOrder(db, store, ...input.data))) return GONE
	revalidatePath("/dashboard", "layout")
	return { ok: true, message: DONE[input.data[1]] }
}

export async function loadSampleAction(): Promise<Result> {
	const { store } = await currentStore()
	const built = await loadSample(db, store.id, dayIn(store.timeZone))
	revalidatePath("/dashboard", "layout")
	return built
		? { ok: true, message: "Loja de exemplo pronta." }
		: { ok: false, message: "Sua loja já tem produtos." }
}

// Signs in to the shared account. The password never reaches the browser: it
// lives in the environment and is spent here, on the server.
export async function signInAsVisitor(): Promise<Result> {
	if (!env.DEMO_MODE) return { ok: false, message: "A demonstração está desligada." }

	const { user } = await auth.api.signInEmail({
		body: { email: env.DEMO_EMAIL, password: env.DEMO_PASSWORD },
		headers: await headers(),
	})
	const store = await storeOf(db, user.id)
	await loadSample(db, store.id, dayIn(store.timeZone))
	return { ok: true, message: "" }
}
