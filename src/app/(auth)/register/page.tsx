import Link from "next/link"

import { AccountForm } from "@/components/account-form"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function RegisterPage() {
	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-2xl">Criar conta</CardTitle>
			</CardHeader>
			<CardContent className="space-y-6">
				<AccountForm kind="register" />
				<p className="text-center text-gray-600 text-sm">
					Já tem conta?{" "}
					<Link href="/login" className="text-emerald-800 underline">
						Entrar
					</Link>
				</p>
			</CardContent>
		</Card>
	)
}
