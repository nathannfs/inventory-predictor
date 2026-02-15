# Template SaaS

Template opinativo para projetos SaaS com Next.js, focado em escalabilidade, type-safety e boas práticas.

## Stack Tecnológica

- **Framework**: Next.js 16 (App Router)
- **Linguagem**: TypeScript com tipagem estrita
- **Estilização**: Tailwind CSS + tailwind-variants + tailwind-merge
- **Banco de Dados**: Supabase (PostgreSQL)
- **Autenticação**: Supabase Auth
- **Estado**: TanStack Query (React Query) com Optimistic Updates
- **Validação**: Zod
- **Formulários**: React Hook Form + Zod
- **Ícones**: Lucide React
- **Datas**: date-fns
- **Temas**: next-themes (Dark/Light mode)
- **Toasts**: Sonner

## Getting Started

```bash
# Instalar dependências
pnpm install

# Rodar em desenvolvimento
pnpm dev

# Build para produção
pnpm build

# Lint
pnpm lint

# Format
pnpm format
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

## Estrutura do Projeto

```arc
src/
├── app/                        # Rotas Next.js
│   ├── (public)/              # Rotas públicas (landing, auth)
│   │   ├── (auth)/           # Grupo de autenticação
│   │   │   ├── sign-in/      # Página de login
│   │   │   └── sign-up/      # Página de cadastro
│   │   └── page.tsx          # Landing page
│   ├── (private)/             # Rotas privadas (autenticadas)
│   │   └── products/         # Exemplo de página de feature
│   ├── layout.tsx            # Root layout
│   ├── providers.tsx         # Context providers (Theme, Query, Toast)
│   └── globals.css           # Estilos globais e design tokens
├── features/                  # Features modulares
│   ├── _template/            # Template para novas features
│   └── products/             # Exemplo completo de feature
│       ├── schema.ts         # Validação Zod
│       ├── types/            # Tipos TypeScript
│       ├── actions.ts        # Server Actions
│       ├── hooks/            # React Query hooks
│       └── components/       # Componentes da feature
├── components/
│   ├── ui/                   # Componentes reutilizáveis (Button, Input, etc)
│   └── layout/               # Componentes de layout (ThemeToggle, etc)
├── lib/
│   ├── supabase/             # Clientes Supabase (client/server)
│   └── utils.ts              # Utilitários (cn, etc)
├── hooks/                     # Hooks globais (useToast, etc)
└── utils/
    └── formatters.ts         # Formatadores (moeda, telefone, etc)
```

## Criando uma Nova Feature

1. **Use o template**:

   ```bash
   cp -r src/features/_template src/features/sua-feature
   ```

2. **Siga a estrutura**:
   - `schema.ts` - Validação com Zod
   - `types/index.ts` - Tipos estendendo Supabase
   - `actions.ts` - Server Actions para mutações
   - `hooks/use-*.ts` - React Query com Optimistic Updates
   - `components/` - UI específica da feature

3. **Exemplo completo**: Veja `src/features/products/` e `src/app/(private)/products/page.tsx`

4. **Documentação completa**: Leia `instructions.md`

## Padrões de Código

### Tipagem

- Sempre estenda tipos do Supabase (`src/lib/supabase/types.ts`)
- Use `import type` para tipos
- Evite `any` a todo custo

### Data Fetching

- **Leitura**: `useQuery` com Supabase client-side
- **Escrita**: `useMutation` chamando Server Actions
- **Sempre implemente Optimistic Updates**

### Componentes

- Server Components por padrão
- Client Components (`"use client"`) apenas quando necessário
- Use tokens semânticos do tema (nunca `bg-blue-500`, sempre `bg-primary`)
- Componentes acessíveis (aria-labels, roles, foco visível)

### Formulários

- React Hook Form + zodResolver
- Reutilize schemas do `schema.ts`
- Use formatters de `src/utils/formatters.ts`

## Design System

O projeto inclui um design system com tokens semânticos que se adaptam ao tema:

- `bg-background` / `text-foreground` - Fundo e texto principal
- `bg-card` / `text-card-foreground` - Cards
- `bg-primary` / `text-primary-foreground` - Ações principais
- `bg-muted` / `text-muted-foreground` - Elementos secundários
- `border-border` - Bordas

Veja mais em `src/app/globals.css`.

## Componentes UI

Todos os componentes UI estão em `src/components/ui/`:

- Button (com variantes)
- Input
- Label (sempre com htmlFor)
- Dialog
- Table (com exports granulares)
- Switch
- Tooltip

Todos usam `tailwind-variants` e `tailwind-merge` para variantes type-safe.

## Deployment

Este projeto está pronto para deploy em:

- **Vercel** (recomendado)
- **Netlify**
- Qualquer plataforma que suporte Next.js

Não esqueça de configurar as variáveis de ambiente do Supabase:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Documentação

- **Padrões completos**: `instructions.md`
- **Template de feature**: `src/features/_template/README.md`
- **Exemplo de feature**: `src/features/products/`

---

Feito com ❤️ para acelerar o desenvolvimento de projetos SaaS.
