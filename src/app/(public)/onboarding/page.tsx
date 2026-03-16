import { redirect } from "next/navigation"
import { OnboardingForm } from "@/features/organizations/components/onboarding-form"
import {
  resolveRequestOrganization,
  resolveRequestUser,
} from "@/lib/supabase/server"

export default async function OnboardingPage() {
  const user = await resolveRequestUser()

  if (!user) {
    redirect("/sign-in")
  }

  const organization = await resolveRequestOrganization()

  if (organization.orgId && organization.orgSubdomain) {
    redirect("/dashboard")
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-6 py-16">
      <section className="rounded-md border border-border bg-card p-8 shadow-sm">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-foreground">
            Configure sua organização
          </h1>
          <p className="text-sm text-muted-foreground">
            Defina o nome da empresa e o slug para criar seu ambiente
            multi-tenant.
          </p>
        </div>
        <OnboardingForm />
      </section>
    </main>
  )
}
