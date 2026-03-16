"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createOrganizationAction } from "@/features/organizations/actions"
import { useToast } from "@/hooks/use-toast"

export function OnboardingForm() {
  const { toast } = useToast()
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const normalizedSlug = slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name || !normalizedSlug) {
      toast.error("Informe nome e slug da organização")
      return
    }

    setIsSubmitting(true)
    try {
      const result = await createOrganizationAction({
        name,
        slug: normalizedSlug,
      })

      if (!result.success || !result.redirectUrl) {
        toast.error(result.error || "Falha ao criar organização")
        return
      }

      toast.success("Organização criada. Redirecionando...")
      window.location.assign(result.redirectUrl)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="org-name">Nome da empresa</Label>
        <Input
          id="org-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Minha Loja LTDA"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="org-slug">Slug</Label>
        <Input
          id="org-slug"
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          placeholder="minha-loja"
          required
        />
        <p className="text-xs text-muted-foreground">
          URL final: {normalizedSlug || "slug"}.seu-dominio/dashboard
        </p>
      </div>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Criando organização..." : "Criar organização"}
      </Button>
    </form>
  )
}
