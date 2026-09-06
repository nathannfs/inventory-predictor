"use client"

import { Loader2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/ui/password-input"
import { useToast } from "@/hooks/use-toast"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

function getAuthErrorMessage(
  error: { message?: string; code?: string } | null,
) {
  if (!error) return "Erro inesperado de autenticação"

  if (error.code === "over_request_rate_limit") {
    return "Muitas tentativas em pouco tempo. Aguarde 1-2 minutos e tente novamente."
  }

  return error.message || "Falha ao autenticar"
}

export default function SignInPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!email || !password) {
      toast.error("Preencha email e senha")
      return
    }

    setLoading(true)

    try {
      const supabase = createSupabaseBrowserClient()
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        toast.error(getAuthErrorMessage(error))
        return
      }

      toast.success("Login realizado com sucesso")
      router.push("/dashboard")
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-16">
      <div className="rounded-md border border-border bg-card p-8 shadow-sm">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold text-foreground">Acesse</h1>
          <p className="text-sm text-muted-foreground">
            Entrar com email para acessar a área privada.
          </p>
        </div>
        <div className="mt-6 rounded-md border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium text-foreground">Conta de demonstração</p>
          <p className="mt-1 text-muted-foreground">
            Entre com visitante@nathannfs.com e a senha estoque2026 para ver uma
            loja com 12 SKUs, 90 dias de venda e o ponto de recompra calculado.
          </p>
        </div>

        <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="voce@empresa.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Senha</Label>
            <PasswordInput
              id="password"
              placeholder="********"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Entrando...
              </>
            ) : (
              "Entrar"
            )}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Ainda não tem conta?{" "}
          <Link
            className="text-primary underline-offset-4 hover:underline"
            href="/sign-up"
            prefetch
          >
            Criar conta
          </Link>
        </p>
      </div>
    </main>
  )
}
