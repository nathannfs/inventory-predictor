"use client"

import { type FormEvent, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"

const FAILED = "Não deu certo agora. Tente de novo."

export function NameForm({ name, email }: { name: string; email: string }) {
	const [pending, setPending] = useState(false)

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		setPending(true)
		const value = String(new FormData(event.currentTarget).get("name"))
		const { error } = await authClient.updateUser({ name: value })
		if (error) toast.error(error.message ?? FAILED)
		else toast.success("Nome salvo")
		setPending(false)
	}

	return (
		<form onSubmit={submit} className="space-y-4">
			<div className="space-y-2">
				<Label htmlFor="name">Nome</Label>
				<Input id="name" name="name" defaultValue={name} required />
			</div>
			<div className="space-y-2">
				<Label htmlFor="email">E-mail</Label>
				<Input id="email" type="email" value={email} readOnly disabled />
			</div>
			<Button type="submit" disabled={pending}>
				Salvar nome
			</Button>
		</form>
	)
}

export function PasswordForm() {
	const [pending, setPending] = useState(false)

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		const form = event.currentTarget
		const data = new FormData(form)
		setPending(true)
		const { error } = await authClient.changePassword({
			currentPassword: String(data.get("current")),
			newPassword: String(data.get("next")),
			revokeOtherSessions: true,
		})
		if (error) {
			toast.error(
				error.code === "INVALID_PASSWORD"
					? "A senha atual está errada."
					: (error.message ?? FAILED),
			)
		} else {
			form.reset()
			toast.success("Senha trocada. Os outros aparelhos foram desconectados.")
		}
		setPending(false)
	}

	return (
		<form onSubmit={submit} className="space-y-4">
			<div className="space-y-2">
				<Label htmlFor="current">Senha atual</Label>
				<Input
					id="current"
					name="current"
					type="password"
					autoComplete="current-password"
					required
				/>
			</div>
			<div className="space-y-2">
				<Label htmlFor="next">Senha nova</Label>
				<Input
					id="next"
					name="next"
					type="password"
					autoComplete="new-password"
					minLength={8}
					required
				/>
			</div>
			<Button type="submit" disabled={pending}>
				Trocar senha
			</Button>
		</form>
	)
}
