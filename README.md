# Inventory Predictor Global

Plataforma SaaS multi-tenant para previsao de inventario global com Next.js (App Router), TypeScript, Supabase e React Query.

Este README foi escrito para ser consumido por humanos e por IA: ele descreve com precisão o que existe hoje no template, o que é mock, o que está pronto para produção e o que ainda precisa ser desenvolvido.

## 1) Resumo Executivo

- Objetivo do template: acelerar início de um SaaS com arquitetura por features, design system próprio e fluxo CRUD de referência.
- Status geral: base sólida de frontend + estrutura de features pronta; backend real (auth/DB) ainda não integrado nas telas principais.
- Público ideal: times que querem um starter opinativo e já organizando código por domínio.

## 2) Stack Atual

### Framework e linguagem

- Next.js 16.1.6 (App Router)
- React 19.2.3
- TypeScript (strict)

### UI e experiência

- Tailwind CSS v4
- tailwind-variants + tailwind-merge
- Lucide React (ícones)
- next-themes (tema light/dark/system)
- Sonner (toasts)

### Dados e validação

- Supabase SSR client (`@supabase/ssr`) + `@supabase/supabase-js`
- TanStack React Query v5
- Zod
- React Hook Form + `@hookform/resolvers`
- nuqs (estado via URL)
- date-fns

### Qualidade

- Biome (lint + format)
- Scripts:
  - `pnpm dev`
  - `pnpm build`
  - `pnpm lint`
  - `pnpm format`

## 3) Estrutura Real do Projeto

```txt
src/
  app/
    (public)/
      (auth)/
        sign-in/page.tsx
        sign-up/page.tsx
      layout.tsx
      page.tsx
    (private)/
      dashboard/page.tsx
      example/page.tsx
      products/page.tsx
      profile/page.tsx
      settings/page.tsx
      layout.tsx
    globals.css
    layout.tsx
    providers.tsx
  components/
    layout/
      private-shell.tsx
      profile-menu.tsx
      theme-toggle.tsx
    ui/
      button.tsx
      dialog.tsx
      dropdown-menu.tsx
      input.tsx
      label.tsx
      password-input.tsx
      separator.tsx
      slot.tsx
      switch.tsx
      table.tsx
      tooltip.tsx
  features/
    _template/
      README.md
      actions.ts
      schema.ts
      hooks/use-[entity].ts
      types/index.ts
      components/[entity]-*.tsx
    products/
      actions.ts
      schema.ts
      hooks/use-products.ts
      types/index.ts
      components/product-*.tsx
  hooks/
    use-toast.ts
  lib/
    supabase/
      client.ts
      server.ts
      types.ts
    utils.ts
  utils/
    formatters.ts
```

## 4) O Que Já Está Pronto

### 4.1 Layout e navegação privada

- Shell privada com:
  - Sidebar colapsável
  - Itens com subitens
  - Breadcrumb gerado a partir de `navItems` (sem mapa manual separado)
  - Header com toggle do tema
  - Menu de perfil com links
- Área de conteúdo privada com padding e scroll estáveis.

### 4.2 Design system base

Componentes reutilizáveis funcionando:

- `Button` com variantes (`primary`, `secondary`, `outline`, `ghost`, `destructive`, `link`)
- `Input`, `Label`, `Switch`, `Tooltip`
- `Dialog` custom com:
  - Fechamento por `Esc` e clique fora
  - Estrutura `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter`
  - `overflow-y-auto` para conteúdo longo
- `DropdownMenu` custom com trigger/content/item/separator
- `Table` com exports granulares
- `PasswordInput` com mostrar/esconder senha

### 4.3 Tema e providers

- `ThemeProvider` com `system` por padrão
- `QueryClientProvider` com defaults (`staleTime`, `refetchOnWindowFocus`)
- `Toaster` global
- Tokens semânticos de tema em `globals.css`

### 4.4 Feature de referência (products)

- Estrutura completa de feature (`schema`, `types`, `actions`, `hooks`, `components`)
- CRUD completo no frontend
- React Query com optimistic update + rollback + invalidation
- Formulário com Zod + RHF
- Formatação de moeda/telefone
- Grid/tabela + dialogs de criar/editar/deletar

## 5) O Que Está Parcial / Mock

### 5.1 Auth de tela

- Páginas `sign-in` e `sign-up` são UI pronta, porém sem integração real de autenticação.
- Não existe fluxo real de login/logout/registro nas páginas públicas.

### 5.2 Proteção de rotas privadas

- Grupo `(private)` é apenas organização de rotas.
- Não há middleware nem guard server-side bloqueando acesso de usuário não autenticado.

### 5.3 Feature products

- `actions.ts` usa ações mockadas com delay (sem persistência em banco).
- `use-products.ts` usa lista mock local (`MOCK_PRODUCTS`).

### 5.4 Tipagem do banco

- `src/lib/supabase/types.ts` está genérico (`Record<string, unknown>`), não é schema real gerado do Supabase.

## 6) O Que Ainda Não Tem

- Testes automatizados (unit/integration/e2e)
- Pipeline de CI configurado no repositório
- Página `/docs` (a landing possui link para `/docs`, mas a rota não existe)
- `.env.example` com variáveis documentadas
- Gestão de sessão completa (refresh/logout/expiração) no app
- RBAC/permissões por papel
- Observabilidade (Sentry, logs estruturados, métricas)

## 7) Pronto Para Produção vs Pronto Para Desenvolvimento

### Pronto para produção (com baixo risco)

- Base visual, componentes de UI e layout
- Organização por features
- Estrutura de providers e padrão de hooks
- Fluxo técnico para formulários e validação

### Pronto para desenvolvimento (mas não produção direta)

- Auth pages
- Produtos CRUD (atualmente mock)
- Supabase types (placeholder)
- Segurança de rotas

## 8) Fluxo Recomendado Para Evoluir Este Template

1. Integrar autenticação real (Supabase Auth) em `sign-in`/`sign-up`.
2. Implementar proteção de rota (middleware + checagem server-side no layout privado).
3. Substituir mocks de `products` por queries/mutations reais no Supabase.
4. Gerar tipagem real do banco em `src/lib/supabase/types.ts`.
5. Criar `.env.example` e validação de env na inicialização.
6. Adicionar testes (ex.: Vitest + Testing Library + Playwright).
7. Ajustar landing (`/docs`) ou remover link quebrado.
8. Configurar CI (lint + build + testes) no PR.

## 9) Convenções e Decisões Importantes

- Arquitetura por feature em `src/features/[feature]`.
- Mutações via server actions.
- Leitura e cache via React Query.
- Validação de entrada via Zod.
- Componentes de UI próprios (sem dependência de kit externo pronto).
- Tokens semânticos de tema (evitar cores hardcoded para suportar dark/light).

## 10) Limitações Técnicas Conhecidas

- `src/features/_template` contém placeholders e está excluída do `tsconfig` (`exclude: ["src/features/_template"]`), portanto serve como blueprint e não como código executável.
- Alguns textos da landing e exemplos são demonstrativos e não representam estado final de produto.

## 11) Como Rodar

```bash
pnpm install
pnpm dev
```

Checks de qualidade:

```bash
pnpm format
pnpm lint
pnpm build
```

## 12) Para Avaliação por IA

Se você quiser avaliar rapidamente se este template serve para seu cenário, use este checklist:

- Precisa de starter com arquitetura por features? -> Sim, pronto.
- Precisa de auth/DB prontos em produção sem mexer? -> Não, ainda falta integração real.
- Precisa de UI base madura para dashboard SaaS? -> Sim.
- Quer evoluir rápido para MVP com padrões organizados? -> Sim.
- Quer projeto enterprise já com testes + CI + observabilidade? -> Ainda não.

---

Se o foco for produtividade de frontend com base arquitetural sólida, este template já entrega bastante.
Se o foco for backend/auth/segurança prontos de fábrica, ele precisa de uma etapa de hardening antes de produção.
