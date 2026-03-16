import { headers } from "next/headers"
import { redirect } from "next/navigation"
import type { ReactNode } from "react"
import {
  resolveRequestOrganization,
  resolveRequestUser,
} from "@/lib/supabase/server"

export default async function PublicLayout({
  children,
}: {
  children: ReactNode
}) {
  const requestHeaders = await headers()
  const pathname =
    requestHeaders.get("x-pathname") || requestHeaders.get("next-url")
  const user = await resolveRequestUser()

  if (user) {
    const organization = await resolveRequestOrganization()
    if (!organization.orgId) {
      if (
        pathname?.length &&
        pathname !== "/onboarding" &&
        !pathname.startsWith("/onboarding/")
      ) {
        redirect("/onboarding")
      }
    } else if (pathname?.startsWith("/onboarding")) {
      redirect("/dashboard")
    }
  }

  return <div className="min-h-screen bg-background">{children}</div>
}
