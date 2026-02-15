import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/ui/password-input"

export default function SignUpPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-16">
      <div className="rounded-md border border-border bg-card p-8 shadow-sm">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold text-foreground">
            Criar conta
          </h1>
          <p className="text-sm text-muted-foreground">
            Use seu email para iniciar o onboarding.
          </p>
        </div>
        <form className="mt-6 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" placeholder="Seu nome" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="voce@empresa.com" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Senha</Label>
            <PasswordInput id="password" placeholder="********" />
          </div>
          <Button type="submit">Criar conta</Button>
        </form>
        <p className="mt-4 text-sm text-muted-foreground text-center">
          Já possui conta?{" "}
          <Link
            className="text-primary underline-offset-4 hover:underline"
            href="/sign-in"
            prefetch
          >
            Entrar
          </Link>
        </p>
      </div>
    </main>
  )
}
