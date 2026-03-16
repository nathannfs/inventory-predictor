"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ThemeProvider } from "next-themes"
import { NuqsAdapter } from "nuqs/adapters/next/app"
import { type ReactNode, useState } from "react"
import { Toaster } from "sonner"
import { OrganizationProvider } from "@/hooks/use-organization"
import type { OrganizationContextValue } from "@/lib/organization"

export function Providers({
  children,
  organization,
}: {
  children: ReactNode
  organization: OrganizationContextValue
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  )

  return (
    <OrganizationProvider value={organization}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <NuqsAdapter>
          <QueryClientProvider client={queryClient}>
            {children}
            <Toaster richColors position="top-right" />
          </QueryClientProvider>
        </NuqsAdapter>
      </ThemeProvider>
    </OrganizationProvider>
  )
}
