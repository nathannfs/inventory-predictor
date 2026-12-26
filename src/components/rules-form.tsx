"use client"

import { type FormEvent, useState, useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { saveRulesAction } from "@/lib/actions"
import type { Rules } from "@/lib/forecast"

const FIELDS = [
	{ name: "leadTimeDays", label: "Prazo do fornecedor, em dias", min: 0, max: 365 },
	{ name: "coverageDays", label: "Comprar para quantos dias", min: 1, max: 365 },
	{ name: "packSize", label: "Unidades por caixa", min: 1, max: 10_000 },
] as const

export function RulesForm({ productId, rules }: { productId: string; rules: Rules }) {
	const [automatic, setAutomatic] = useState(rules.safetyStock === null)
	const [pending, start] = useTransition()

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		const form = new FormData(event.currentTarget)
		const read = (name: string) => Number(form.get(name))
		start(async () => {
			try {
				const result = await saveRulesAction(productId, {
					leadTimeDays: read("leadTimeDays"),
					coverageDays: read("coverageDays"),
					packSize: read("packSize"),
					safetyStock: automatic ? null : read("safetyStock"),
				})
				if (result.ok) toast.success(result.message)
				else toast.error(result.message)
			} catch {
				toast.error("Não deu certo agora. Tente de novo.")
			}
		})
	}

	return (
		<form onSubmit={submit} className="space-y-4">
			{FIELDS.map(({ name, label, min, max }) => (
				<div key={name} className="space-y-2">
					<Label htmlFor={name}>{label}</Label>
					<Input
						id={name}
						name={name}
						type="number"
						inputMode="numeric"
						min={min}
						max={max}
						defaultValue={rules[name]}
						required
					/>
				</div>
			))}
			<label className="flex items-center gap-2 text-gray-900 text-sm">
				<input
					type="checkbox"
					className="size-4 accent-emerald-700"
					checked={automatic}
					onChange={(event) => setAutomatic(event.target.checked)}
				/>
				Calcular a folga sozinho
			</label>
			{automatic ? null : (
				<div className="space-y-2">
					<Label htmlFor="safetyStock">Folga, em unidades</Label>
					<Input
						id="safetyStock"
						name="safetyStock"
						type="number"
						inputMode="numeric"
						min={0}
						max={100_000}
						defaultValue={rules.safetyStock ?? 0}
						required
					/>
				</div>
			)}
			<Button type="submit" disabled={pending}>
				{pending ? "Salvando..." : "Salvar regras"}
			</Button>
		</form>
	)
}
