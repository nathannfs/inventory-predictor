import { eq } from "drizzle-orm"

import { db } from "@/api/db"
import { shopifyConnections } from "@/api/db/schema"
import { env, shopifyEnabled } from "@/api/env"
import { currentStore } from "@/api/session"
import { NameForm, PasswordForm } from "@/components/profile-forms"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const RESULT: Record<string, string> = {
	connected: "Loja conectada e produtos importados.",
	off: "A conexão com a Shopify está desligada nesta demonstração.",
	"bad-name": "Confira o endereço da loja. Ele termina em .myshopify.com.",
	refused: "A Shopify não confirmou o pedido. Comece de novo.",
	"shop-taken": "Essa loja já está ligada a outra conta.",
	"store-in-use": "Esta conta já está ligada a outra loja.",
	failed: "Não deu para ler a loja agora. Tente de novo.",
}

export default async function SettingsPage({
	searchParams,
}: {
	searchParams: Promise<{ shopify?: string }>
}) {
	const { user, store } = await currentStore()
	const { shopify } = await searchParams
	const [connection] = await db
		.select({ shop: shopifyConnections.shop })
		.from(shopifyConnections)
		.where(eq(shopifyConnections.storeId, store.id))
	const available = shopifyEnabled && !(env.DEMO_MODE && user.email === env.DEMO_EMAIL)
	const message = shopify ? RESULT[shopify] : undefined

	return (
		<div className="space-y-6">
			<h1 className="font-bold text-3xl text-gray-900">Configurações</h1>
			{message ? (
				<p role="status" className="rounded-lg border bg-white p-4 text-gray-900">
					{message}
				</p>
			) : null}
			<div className="grid items-start gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Shopify</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						{connection ? (
							<p className="text-gray-700">Ligada a {connection.shop}.</p>
						) : null}
						{available ? (
							<form action="/api/shopify/connect" method="get" className="space-y-4">
								<div className="space-y-2">
									<Label htmlFor="shop">Endereço da loja</Label>
									<Input
										id="shop"
										name="shop"
										placeholder="minha-loja.myshopify.com"
										defaultValue={connection?.shop}
										required
									/>
								</div>
								<Button type="submit">
									{connection ? "Conectar de novo" : "Conectar loja"}
								</Button>
							</form>
						) : (
							<p className="text-gray-700">
								A conexão com uma loja de verdade está desligada nesta demonstração. Os
								produtos e as vendas daqui são inventados.
							</p>
						)}
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>Perfil</CardTitle>
					</CardHeader>
					<CardContent>
						<NameForm name={user.name} email={user.email} />
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>Senha</CardTitle>
					</CardHeader>
					<CardContent>
						<PasswordForm />
					</CardContent>
				</Card>
			</div>
		</div>
	)
}
