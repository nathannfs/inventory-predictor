# Project Next - Padrões de Desenvolvimento e Arquitetura

Este documento serve como referência de arquitetura, padrões de código e boas práticas para o projeto Orderly Flow Next. Siga estas diretrizes ao adicionar novas funcionalidades ou refatorar código existente.

## 1. Visão Geral da Stack Tecnológica

- **Framework**: Next.js 16 (App Router)
- **Linguagem**: TypeScript
- **Estilização**: Tailwind CSS + componentes customizados (tailwind-variants)
- **Banco de Dados**: Supabase (PostgreSQL)
- **Autenticação**: Supabase Auth
- **Gerenciamento de Estado Server-Side**: TanStack Query (React Query)
- **Validação de Schema**: Zod
- **Ícones**: Lucide React
- **Datas**: date-fns

## 2. Estrutura de Diretórios

O projeto segue uma arquitetura baseada em **Features**. Funcionalidades específicas devem residir em sua própria pasta dentro de `src/features`.

### Estrutura de uma Feature

Cada feature (ex: `transactions`, `orders`, `payments`, `admin`) deve seguir estritamente esta estrutura:

```
src/features/[nome-da-feature]/
├── actions.ts          # Server Actions para mutações (create, update, delete)
├── schema.ts           # Schemas Zod para validação de entrada
├── types/
│   └── index.ts        # Definições de tipos TypeScript (estendendo Supabase types)
├── hooks/
│   └── use-[nome].ts   # Custom Hooks do React Query para data fetching e mutations
└── components/         # Componentes UI específicos da feature (Dialogs, Cards, Forms)
```

**Template e Exemplo Completo:**

- Template: `src/features/_template/` - Use como base para novas features
- Exemplo: `src/features/products/` - Feature completa para referência
- Página exemplo: `src/app/(private)/products/page.tsx`

### Outros Diretórios Importantes

- `src/app`: Rotas e páginas do Next.js.
  - `src/app/(private)`: Rotas privadas com autenticação obrigatoria.
  - `src/app/(public)`: Rotas publicas (auth, landing, cadastro, etc.).
- `src/components/ui`: Componentes reutilizáveis customizados (acessiveis, com variantes).
- `src/hooks`: Hooks globais reutilizáveis (`use-auth`, `use-toast`, `use-mobile`, etc.).
- `src/lib`: Utilitários e configurações (`supabase/client`, `utils.ts`, `safe-action.ts`).

## 3. Padrões de Desenvolvimento

### 3.1. Tipagem (Type Safety)

A tipagem é crítica. **Nunca redefina tipos do zero** se eles existirem no banco de dados.

1. **Fonte da Verdade**: `src/lib/supabase/types.ts`.
2. **Extensão**: Crie os tipos da feature em `src/features/[feature]/types/index.ts` estendendo os tipos do banco.
3. **Use `import type`**: Sempre use `import type` para importar definições de tipos.

**Exemplo Correto:**

```typescript
// src/features/transactions/types/index.ts
import type { Database } from "@/lib/supabase/types";

type TransactionRow = Database["public"]["Tables"]["transactions"]["Row"];

export interface Transaction extends Omit<TransactionRow, "status"> {
  // Redefina campos se necessário (ex: Enums mais estritos ou joins)
  status: "pending" | "completed";
  category?: Category | null; // Relações
}
```

### 3.2. Data Fetching & Mutations

Use **React Query** para todo gerenciamento de estado assíncrono.

- **Leitura (Read)**: Use `useQuery` chamando o cliente Supabase Client-Side.
- **Escrita (Write)**: Use `useMutation` chamando **Server Actions**.

**Exemplo de Hook (`src/features/[feature]/hooks/use-[feature].ts`):**

```typescript
export function useTransactions() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Leitura
  const query = useQuery({
    queryKey: ["transactions", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("transactions").select("*");
      if (error) throw error;
      return data as Transaction[];
    },
    enabled: !!user,
  });

  // Escrita com Optimistic Update
  const createMutation = useMutation({
    mutationFn: async (input: CreateTransactionInput) => {
      const result = await createTransactionAction(input);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    // Optimistic Update: Atualiza a UI antes da resposta do servidor
    onMutate: async (newItem) => {
      // Cancela queries em andamento para não sobrescrever o otimista
      await queryClient.cancelQueries({ queryKey: ["transactions"] });

      // Snapshot do estado anterior
      const previousData = queryClient.getQueryData(["transactions", user?.id]);

      // Atualiza o cache com o novo item (com ID temporário se necessário)
      queryClient.setQueryData(
        ["transactions", user?.id],
        (old: Transaction[] = []) => [
          ...old,
          {
            ...newItem,
            id: "temp-id",
            created_at: new Date().toISOString(),
          } as Transaction,
        ],
      );

      return { previousData };
    },
    // Rollback: Volta ao estado anterior em caso de erro
    onError: (err, newItem, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(
          ["transactions", user?.id],
          context.previousData,
        );
      }
      toast.error("Erro ao realizar operação");
    },
    // Invalidação Robusta: Garante que os dados reais sejam buscados
    onSettled: () => {
      queryClient.invalidateQueries({
        // Predicate garante que TODAS as queries que começam com "transactions" sejam invalidadas
        predicate: (query) => query.queryKey[0] === "transactions",
      });
    },
  });

  return { ...query, createMutation };
}
```

### 3.3. Server Actions e Validação

Todas as mutações devem ser implementadas como Server Actions em `src/features/[feature]/actions.ts`.
Use **Zod** para validar os dados de entrada.

**Exemplo (`src/features/[feature]/actions.ts`):**

```typescript
"use server";

import { createSafeAction } from "@/lib/safe-action"; // Se disponível, ou validação manual
import { createTransactionSchema } from "./schema";
import { supabase } from "@/lib/supabase/server"; // Cliente Server-Side

export async function createTransaction(input: CreateTransactionInput) {
  // Validação com Zod
  const validated = createTransactionSchema.parse(input);

  // Lógica do banco de dados
  const { data, error } = await supabase
    .from("transactions")
    .insert(validated)
    .select();

  if (error) return { success: false, error: error.message };
  return { success: true, data };
}
```

### 3.4. Componentes UI

- **Não usar mais libs de UI**. Crie/reutilize componentes customizaveis com variantes usando **`tailwind-merge`** e **`tailwind-variants`**.
- Os componentes base devem viver em `src/components/ui` com API simples, acessivel e composavel.
- Componentes devem ser **totalmente acessiveis** (aria-label, foco visivel, roles corretas) e otimizados.
- Para componentes de wrapper (ex: tabelas), exponha exportacoes granulares (ex: `Table`, `TableHeader`, `TableHead`, `TableBody`, `TableRow`, `TableCell`).
- Utilize `lucide-react` para icones.
- Use `date-fns` para formatacao de datas.
- Utilize o hook `useToast` (`sonner`) para feedback ao usuario apos acoes.
- Mantenha componentes especificos da feature dentro de `src/features/[feature]/components`.

### 3.5. Gerenciamento de Estado de URL (Filters)

Para filtros, buscas e paginação, utilize a biblioteca `nuqs` para sincronizar o estado com a URL. Isso permite compartilhar links com o contexto exato da aplicação.

**Exemplo de Hook de Filtros:**

```typescript
import { useQueryState, parseAsString, parseAsInteger } from "nuqs";

export function useTransactionFilters() {
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1));

  return { search, setSearch, page, setPage };
}
```

### 3.6. Formulários (React Hook Form)

Para formulários complexos, utilize `react-hook-form` integrado com `zod` via `@hookform/resolvers/zod`. Isso garante validação `client-side` imediata reaproveitando os schemas definidos na feature.

**Exemplo:**

```tsx
const form = useForm<CreateTransactionInput>({
  resolver: zodResolver(createTransactionSchema),
  defaultValues: { type: "expense" },
});
```

### 3.7. Estilização Avançada (Tailwind Variants)

Para componentes com múltiplas variantes visuais (ex: badges de status, botões personalizados), utilize **`tailwind-variants`** junto com **`tailwind-merge`**. Evite classes condicionais complexas ou ternários aninhados no `className`.

### 3.8. Server vs Client Components (Next.js App Router)

Adote a estratégia **"Server Component by Default"**.

- **Server Components (Padrão)**: Use para buscar dados, acesso direto ao banco, e renderização estática/dinâmica de HTML. Não possuem interatividade (clicks, states).
- **Client Components (`"use client"`)**: Use **apenas** quando precisar de:
  - Interatividade (`onClick`, `onChange`).
  - Hooks de Estado/Efeito (`useState`, `useEffect`, `useQuery`).
  - APIs do Browser (`localStorage`, `window`).

**Dica**: Mova a lógica interativa para as "folhas" da árvore de componentes. Mantenha o layout e a estrutura principal renderizados no servidor.

### 3.9. Performance e Otimização

- **Imagens**: Sempre use `next/image`. Defina `sizes` para imagens responsivas e `priority` para a imagem principal (LCP) da tela.
- **Fontes**: Use `next/font` para evitar _Layout Shift_ (CLS).
- **Lazy Loading**: Para componentes pesados (Gráficos, Mapas, Editores Ricos), use `next/dynamic` ou `React.lazy` para carregar apenas quando necessário.
- **Memoização**: Em Client Components complexos, use `useMemo` e `useCallback` com sabedoria para evitar re-renders em listas grandes.

### 3.10. Clean Code e Hooks

- **Extração de Lógica**: Se um componente tem muita lógica (vários `useEffect` ou regras de negócio), **extraia para um Custom Hook** (`useCheckout`, `useUserPermissions`). O componente deve focar apenas em _como_ renderizar.
- **Composição**: Evite _Prop Drilling_ (passar props 5 níveis para baixo). Prefira usar "Composition" passando componentes como `children` ou props (Slots).

## 4. Utilitários Globais (Wrappers)

Utilize estes helpers já configurados no projeto:

- **`useAuth`**: Hook para acessar o usuário autenticado e verificar permissões/módulos.
- **`useToast`**: Para notificações toast (`sonner`).
- **`useSeo`**: Hook para gerenciar metadados de página dinamicamente.
- **`cn`**: Utilitário para mesclar classes Tailwind condicionalmente (use em `className`).
- **`formatters`**: Funções de formatação em `src/utils/formatters.ts` (moeda, percentual, telefone, etc.).

**Exemplo de uso dos formatters:**

```tsx
import {
  formatCurrencyInput,
  formatPercentageInput,
  parseCurrencyInput,
  parsePercentageInput,
} from "@/utils/formatters"

<Input
  value={formatCurrencyInput(field.value)}
  onChange={(e) => field.onChange(parseCurrencyInput(e.target.value))}
  placeholder="R$ 0,00"
/>

<Input
  value={formatPercentageInput(field.value)}
  onChange={(e) => field.onChange(parsePercentageInput(e.target.value))}
  placeholder="0,00"
/>
```

## 5. Convenções de Código

- **Nomes de Arquivos**: Kebab-case (ex: `user-edit-dialog.tsx`, `use-transactions.ts`).
- **Exportações**: Prefira Named Exports (`export function Component...`).
- **Importações**: Use caminhos absolutos com `@/` (ex: `import { Button } from "@/components/ui/button"`).
- **Tratamento de Erros**: Sempre trate erros de promessas e exiba feedback visual (toast) ao usuário.

## 6. Padrões de UI/UX e Design System

### 6.1. Design System e Temas (Dark/Light Mode)

Para evitar designs genéricos e garantir suporte nativo ao **Dark Mode**, **NUNCA** utilize cores arbitrárias do Tailwind (ex: `bg-blue-500`, `text-gray-600`).

- **Use Tokens Semânticos**: Utilize as variáveis CSS do projeto que se adaptam ao tema:
  - `bg-background` / `text-foreground`: Fundo e texto principal.
  - `bg-muted` / `text-muted-foreground`: Elementos secundários/desabilitados.
  - `bg-primary` / `text-primary-foreground`: Ações principais.
  - `border-border` / `border-input`: Bordas de containers e inputs.
- **Troca de Tema**: O projeto utiliza `next-themes`.
  - Componente padrão: `src/components/layout/theme-toggle.tsx`.
  - Hook: `useTheme()` para lógica condicional baseada no tema (evite se possível, prefira CSS/Tailwind classes).

**Exemplo Correto vs Incorreto:**

```tsx
// ❌ INCORRETO (Não suporta dark mode nativamente, visual genérico)
<div className="bg-white text-black border-gray-200">...</div>

// ✅ CORRETO (Visual consistente e adaptável)
<div className="bg-card text-card-foreground border-border">...</div>
```

### 6.2. Acessibilidade (A11y)

Toda interface deve ser acessível por padrão.

- **HTML Semântico**: Use `<main>`, `<section>`, `<article>`, `<header>`, `<footer>` em vez de apenas `<div>`.
- **Botões de Ícone**: Sempre inclua um `<span className="sr-only">Label</span>` ou `aria-label` para leitores de tela.
- **Foco**: Garanta que elementos interativos tenham estados de foco visíveis (`ring-offset-background`, etc).

### 6.3. Responsividade

- **Mobile-First**: Desenvolva pensando primeiro em telas pequenas e use breakpoints (`sm:`, `md:`, `lg:`) para expandir.
- **Grids Fluidos**: Prefira `grid-cols-1 md:grid-cols-2 lg:grid-cols-4` para layouts adaptáveis.

## 7. Definition of Done (DoD)

Antes de considerar uma tarefa finalizada:

1. **Tipagem Estrita**: Nenhum tipo `any` presente?
2. **Lint/Build**: `pnpm lint && pnpm build` passam sem erros? (Crucial para CI/CD).
3. **Responsividade**: Testou em Mobile (375px), Tablet (768px) e Desktop (1280px+)?
4. **Tema**: Verificou se o componente quebra no Dark Mode?
5. **Acessibilidade**: Tags semânticas usadas? Labels em botões icon-only?
6. **Performance**: Imagens otimizadas? Componentes pesados lazy-loaded?

## 8. Padronização de Commits

Siga o padrão **Conventional Commits** para manter o histórico claro e automotizável:

- `feat:` Nova funcionalidade (ex: `feat: add supplier management`)
- `fix:` Correção de bug (ex: `fix: transaction calculation error`)
- `style:` Formatação, CSS, faltou ponto e vírgula, etc.
- `refactor:` Mudança de código que não altera funcionalidade (ex: `refactor: move hooks to feature folder`)
- `chore:` Atualização de build, configurações, dependências
