/**
 * Página de Exemplo - Demonstração de Feature CRUD
 *
 * Esta página demonstra como implementar um CRUD completo seguindo
 * a arquitetura de features do projeto. Use este código como referência
 * ao criar novas funcionalidades.
 *
 * Estrutura demonstrada:
 * - Schema: Validação com Zod
 * - Types: Tipagem TypeScript
 * - Actions: Server Actions (mock para exemplo)
 * - Hooks: React Query com Optimistic Updates
 * - Components: UI components (Dialog, Card, Table)
 *
 * NOTA: Esta é uma implementação mock para fins educacionais.
 * Em produção, substitua os dados mock por chamadas reais ao Supabase.
 */

"use client"

import { Info, LayoutGrid, Plus, Table as TableIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"

export default function ExamplePage() {
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")

  return (
    <div className="container mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-foreground">
            Página de Exemplo
          </h1>
          <p className="text-muted-foreground">
            Demonstração da arquitetura de features deste template
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === "grid" ? "primary" : "outline"}
            size="sm"
            onClick={() => setViewMode("grid")}
            aria-label="Visualização em grade"
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "table" ? "primary" : "outline"}
            size="sm"
            onClick={() => setViewMode("table")}
            aria-label="Visualização em tabela"
          >
            <TableIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Info Box */}
      <div className="rounded-md border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
        <div className="flex gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
          <div className="space-y-2 text-sm">
            <p className="font-medium text-blue-900 dark:text-blue-100">
              Como usar este template
            </p>
            <div className="space-y-1 text-blue-800 dark:text-blue-200">
              <p>
                1. Copie a pasta{" "}
                <code className="rounded bg-blue-100 px-1 py-0.5 dark:bg-blue-900/50">
                  src/features/_template
                </code>{" "}
                para criar sua feature
              </p>
              <p>
                2. Renomeie os placeholders [Entity], [entity], etc. com o nome
                da sua feature
              </p>
              <p>3. Implemente os schemas, types, actions e hooks</p>
              <p>4. Crie os componentes UI e a página</p>
              <p>
                5. Consulte{" "}
                <code className="rounded bg-blue-100 px-1 py-0.5 dark:bg-blue-900/50">
                  instructions.md
                </code>{" "}
                para padrões detalhados
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Example Content */}
      <div className="rounded-md border border-border bg-card p-8">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Plus className="h-8 w-8 text-primary" />
          </div>
          <h2 className="mb-2 text-xl font-semibold text-card-foreground">
            Implemente sua Feature
          </h2>
          <p className="mx-auto max-w-md text-muted-foreground">
            Esta página demonstra a estrutura básica. Para um exemplo completo
            de CRUD, copie o template em{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-foreground">
              src/features/_template
            </code>{" "}
            e implemente sua lógica de negócio.
          </p>
        </div>
      </div>

      {/* Architecture Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-md border border-border bg-card p-4">
          <h3 className="mb-2 font-semibold text-card-foreground">
            React Query
          </h3>
          <p className="text-sm text-muted-foreground">
            Gerenciamento de estado assíncrono com cache automático e optimistic
            updates
          </p>
        </div>
        <div className="rounded-md border border-border bg-card p-4">
          <h3 className="mb-2 font-semibold text-card-foreground">
            Server Actions
          </h3>
          <p className="text-sm text-muted-foreground">
            Mutações seguras no servidor com validação Zod e autenticação
          </p>
        </div>
        <div className="rounded-md border border-border bg-card p-4">
          <h3 className="mb-2 font-semibold text-card-foreground">
            Type Safety
          </h3>
          <p className="text-sm text-muted-foreground">
            Tipos TypeScript estritos estendendo definições do Supabase
          </p>
        </div>
      </div>

      {/* Code Structure */}
      <div className="rounded-md border border-border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold text-card-foreground">
          Estrutura de Arquivos da Feature
        </h2>
        <div className="space-y-2 font-mono text-sm">
          <div className="text-muted-foreground">src/features/[nome]/</div>
          <div className="ml-4 text-muted-foreground">
            ├── <span className="text-foreground">schema.ts</span>
            <span className="ml-4 text-xs opacity-70">Validação com Zod</span>
          </div>
          <div className="ml-4 text-muted-foreground">
            ├── <span className="text-foreground">types/index.ts</span>
            <span className="ml-4 text-xs opacity-70">Tipos TypeScript</span>
          </div>
          <div className="ml-4 text-muted-foreground">
            ├── <span className="text-foreground">actions.ts</span>
            <span className="ml-4 text-xs opacity-70">Server Actions</span>
          </div>
          <div className="ml-4 text-muted-foreground">
            ├── <span className="text-foreground">hooks/use-*.ts</span>
            <span className="ml-4 text-xs opacity-70">React Query hooks</span>
          </div>
          <div className="ml-4 text-muted-foreground">
            └── <span className="text-foreground">components/</span>
            <span className="ml-4 text-xs opacity-70">UI específica</span>
          </div>
        </div>
      </div>
    </div>
  )
}
