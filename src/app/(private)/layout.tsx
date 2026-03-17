import { redirect } from "next/navigation"
import type { ReactNode } from "react"
import { PrivateShell } from "@/components/layout/private-shell"
import {
  resolveRequestOrganization,
  resolveRequestUser,
} from "@/lib/supabase/server"

export default async function PrivateLayout({
  children,
}: {
  children: ReactNode
}) {
  const user = await resolveRequestUser()

  if (!user) {
    redirect("/sign-in")
  }

  const organization = await resolveRequestOrganization()
  if (!organization.orgId) {
    redirect("/onboarding")
  }

  return (
    <PrivateShell
      userId={user.id}
      userName={user.user_metadata?.full_name ?? null}
      userEmail={user.email}
    >
      {children}
    </PrivateShell>
  )
}
