# Feature Template

Esta é a estrutura padrão que deve ser seguida ao criar uma nova feature.

## Estrutura de Arquivos

```arc
src/features/[nome-da-feature]/
├── schema.ts                    # Schemas Zod para validação
├── actions.ts                   # Server Actions para mutações
├── types/
│   └── index.ts                # Tipos TypeScript (estendendo Supabase types)
├── hooks/
│   └── use-[nome].ts           # Custom Hook com React Query
└── components/                  # Componentes UI específicos da feature
    ├── [nome]-dialog.tsx       # Dialog para criar/editar
    ├── [nome]-card.tsx         # Card para exibir item
    └── [nome]-table.tsx        # Tabela para listar itens
```

## Exemplo de Uso

Consulte a página de exemplo para ver como usar o template:

- Página: `src/app/(private)/example/page.tsx`
- Documentation: `instructions.md` na raiz do projeto

## Checklist para Nova Feature

- [ ] Criar schema com Zod em `schema.ts`
- [ ] Definir tipos estendendo Supabase types em `types/index.ts`
- [ ] Criar Server Actions em `actions.ts` (create, update, delete)
- [ ] Criar hook com React Query em `hooks/use-[nome].ts`
- [ ] Implementar Optimistic Updates no hook
- [ ] Criar componentes específicos em `components/`
- [ ] Criar página usando a feature em `src/app/(private)/[nome]/page.tsx`
- [ ] Usar componentes UI da pasta `src/components/ui`
- [ ] Usar formatters de `src/utils/formatters.ts` quando necessário
- [ ] Garantir que todos os componentes são acessíveis (aria-label, roles)
- [ ] Validar com `pnpm lint` e `pnpm build`
