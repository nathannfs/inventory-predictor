"use client"

import Link from "next/link"
import { useState } from "react"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"

const waitlistSchema = z.object({
  fullName: z.string().trim().min(2, "Informe seu nome"),
  email: z
    .email("Informe um email valido")
    .transform((value) => value.toLowerCase()),
})

export default function PublicHomePage() {
  const { toast } = useToast()
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const parsed = waitlistSchema.safeParse({ fullName, email })

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Dados invalidos"
      toast.error(firstError)
      return
    }

    toast.success("Cadastro recebido. Em breve entraremos em contato.")
    setFullName("")
    setEmail("")
  }

  return (
    <main className="relative isolate min-h-screen overflow-hidden px-6 py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(55% 55% at 10% 0%, color-mix(in srgb, var(--primary) 22%, transparent), transparent 70%), radial-gradient(45% 45% at 90% 20%, color-mix(in srgb, var(--accent) 15%, transparent), transparent 70%)",
        }}
      />

      <section className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-2">
        <div className="space-y-6">
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Inventory Predictor Global
          </p>
          <h1 className="max-w-xl text-4xl font-semibold leading-tight text-foreground sm:text-5xl">
            Transforme ruptura de estoque em decisao preditiva.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Plataforma global para prever demanda, reduzir overselling e
            automatizar reabastecimento com IA.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/sign-in" prefetch>
                Acessar plataforma
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/sign-up" prefetch>
                Criar conta
              </Link>
            </Button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-border bg-card p-6 shadow-sm"
        >
          <h2 className="text-xl font-semibold text-card-foreground">
            Waitlist
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Receba acesso prioritario ao launch global.
          </p>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="waitlist-name">Nome</Label>
              <Input
                id="waitlist-name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Seu nome"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="waitlist-email">Email</Label>
              <Input
                id="waitlist-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="voce@empresa.com"
                required
              />
            </div>
            <Button type="submit" className="w-full">
              Entrar na lista
            </Button>
          </div>
        </form>
      </section>
    </main>
  )
}
