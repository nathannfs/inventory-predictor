"use client"

import { useState, useTransition } from "react"

import { Button } from "@/components/ui/button"
import { signInAsVisitor } from "@/lib/actions"

const FAILED = "Não deu para entrar agora. Tente de novo."

export function DemoSignIn() {
	const [pending, start] = useTransition()
	const [error, setError] = useState<string | null>(null)

	return (
		<div className="rounded-lg border bg-gray-50 p-4">
			<p className="font-medium text-gray-900 text-sm">Conta de demonstração</p>
			<p className="mt-1 text-gray-600 text-sm">
				Uma loja de roupa inventada, com doze produtos e três meses de venda. Volta ao
				começo todo dia.
			</p>
			{error ? <p className="mt-2 text-red-700 text-sm">{error}</p> : null}
			<Button
				type="button"
				variant="outline"
				className="mt-3 w-full"
				disabled={pending}
				onClick={() => {
					setError(null)
					start(async () => {
						const result = await signInAsVisitor().catch(() => ({
							ok: false,
							message: FAILED,
						}))
						if (result.ok) window.location.href = "/dashboard"
						else setError(result.message)
					})
				}}
			>
				{pending ? "Entrando..." : "Entrar como visitante"}
			</Button>
		</div>
	)
}
