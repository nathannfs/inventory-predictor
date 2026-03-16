import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import type { ReactNode } from "react"
import { Providers } from "@/app/providers"
import { resolveRequestOrganization } from "@/lib/supabase/server"
import "./globals.css"
import { cn } from "@/lib/utils"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "Inventory Predictor Global",
  description:
    "Global multi-tenant platform for predictive inventory and supplier operations.",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const organization = await resolveRequestOrganization()

  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body
        data-org-id={organization.orgId ?? undefined}
        data-org-subdomain={organization.orgSubdomain ?? undefined}
        className={cn(
          geistSans.variable,
          geistMono.variable,
          "min-h-screen bg-background text-foreground antialiased",
        )}
      >
        <Providers organization={organization}>{children}</Providers>
      </body>
    </html>
  )
}
