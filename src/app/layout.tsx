import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

import { Toaster } from "@/components/ui/sonner"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
	title: "Inventory Predictor | O que comprar antes de faltar",
	description:
		"Lê o estoque e as vendas da loja e diz o que comprar, quanto e até quando.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="pt-BR">
			<body className={inter.className}>
				{children}
				<Toaster theme="light" position="top-center" />
			</body>
		</html>
	)
}
