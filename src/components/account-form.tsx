"use client"

import { type FormEvent, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"

const MESSAGES: Record<string, string> = {
	INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha errados.",
	USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com esse e-mail.",
	PASSWORD_TOO_SHORT: "A senha precisa de pelo menos 8 caracteres.",
}

export function AccountForm({ kind }: { kind: "login" | "register" }) {
	const [pending, setPending] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const creating = kind === "register"

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		setPending(true)
		setError(null)
		const form = new FormData(event.currentTarget)
		const email = String(form.get("email"))
		const password = String(form.get("password"))
		const answer = creating
			? await authClient.signUp.email({ email, password, name: String(form.get("name")) })
			: await authClient.signIn.email({ email, password })
		if (!answer.error) {
			window.location.href = "/dashboard"
			return
		}
		setError(MESSAGES[answer.error.code ?? ""] ?? "Não deu certo agora. Tente de novo.")
		setPending(false)
	}

	return (
		<form onSubmit={submit} className="space-y-4">
			{creating ? (
				<div className="space-y-2">
					<Label htmlFor="name">Nome</Label>
					<Input id="name" name="name" autoComplete="name" required />
				</div>
			) : null}
			<div className="space-y-2">
				<Label htmlFor="email">E-mail</Label>
				<Input id="email" name="email" type="email" autoComplete="email" required />
			</div>
			<div className="space-y-2">
				<Label htmlFor="password">Senha</Label>
				<Input
					id="password"
					name="password"
					type="password"
					autoComplete={creating ? "new-password" : "current-password"}
					minLength={creating ? 8 : undefined}
					required
				/>
			</div>
			{error ? (
				<p role="alert" className="text-red-700 text-sm">
					{error}
				</p>
			) : null}
			<Button type="submit" className="w-full" disabled={pending}>
				{pending ? "Aguarde..." : creating ? "Criar conta" : "Entrar"}
			</Button>
		</form>
	)
}
