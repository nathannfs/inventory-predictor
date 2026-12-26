import Link from "next/link"

import { env } from "@/api/env"
import { AccountForm } from "@/components/account-form"
import { DemoSignIn } from "@/components/demo-sign-in"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export const dynamic = "force-dynamic"

export default function LoginPage() {
	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-2xl">Entrar</CardTitle>
			</CardHeader>
			<CardContent className="space-y-6">
				{env.DEMO_MODE ? <DemoSignIn /> : null}
				<AccountForm kind="login" />
				<p className="text-center text-gray-600 text-sm">
					Não tem conta?{" "}
					<Link href="/register" className="text-emerald-800 underline">
						Criar conta
					</Link>
				</p>
			</CardContent>
		</Card>
	)
}
