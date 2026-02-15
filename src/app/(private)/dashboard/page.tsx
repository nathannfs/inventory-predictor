import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function DashboardPage() {
  return (
    <div className="mx-auto flex w-full flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">
          Este e o espaco para as rotas privadas autenticadas.
        </p>
      </div>
      <div className="rounded-md border border-border bg-card p-6">
        <p className="text-sm text-muted-foreground">
          Configure sua autenticacao e redirecione usuarios autenticados para
          aqui.
        </p>
        <div className="mt-4 flex gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/">Voltar para o publico</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
