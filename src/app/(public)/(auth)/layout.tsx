import { redirect } from "next/navigation"
import type { ReactNode } from "react"
import {
  resolveRequestOrganization,
  resolveRequestUser,
} from "@/lib/supabase/server"

export default async function AuthLayout({
  children,
}: {
  children: ReactNode
}) {
  const user = await resolveRequestUser()

  if (user) {
    const organization = await resolveRequestOrganization()
    if (!organization.orgId) {
      redirect("/onboarding")
    }

    redirect("/dashboard")
  }

  return children
}
