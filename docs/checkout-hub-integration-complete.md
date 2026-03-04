# Checkout Hub Integration - Guia Completo (Auth e assinatura no projeto)

Este documento descreve o fluxo oficial em que o `checkout-hub` apenas envia webhook de compra aprovada e cada projeto mantém seu próprio Auth e tabela de assinaturas.

## Visão Geral

```text
┌─────────────────────┐      ┌──────────────────┐      ┌──────────────────────┐
│ checkout-hub        │─────▶│ send-webhook     │─────▶│ projeto consumidor   │
│ (pagamento aprovado)│ HMAC │ (checkout-hub)   │      │ receive-order        │
└─────────────────────┘      └──────────────────┘      └──────────────────────┘
                                                          │
                                                          ▼
                                                 ┌──────────────────────┐
                                                 │ auth + subscriptions │
                                                 │ do próprio projeto   │
                                                 └──────────────────────┘
                                                          │
                                                          ▼
                                                 ┌──────────────────────┐
                                                 │ check-subscription   │
                                                 │ local do projeto     │
                                                 └──────────────────────┘
```

## Regra de negócio

- Cada projeto tem base de usuários própria (Supabase Auth do projeto).
- Cada projeto tem assinaturas próprias (tabela `subscriptions` local).
- Compra no Projeto A não libera Projeto B por padrão, mesmo com mesmo email.

---

## 1) Responsabilidades

### checkout-hub

- Processa pagamento.
- Dispara webhook para URL do projeto comprador.
- Não valida acesso do usuário ao projeto final.

### projeto consumidor (template-saas)

- Recebe webhook (`receive-order`).
- Cria/atualiza usuário no Auth local do projeto.
- Cria/atualiza assinatura na tabela local `subscriptions`.
- Valida acesso via `check-subscription` local.

---

## 2) O que configurar no checkout-hub

- Cadastrar pós-pagamento do projeto com `webhook_url`.
- Definir segredo compartilhado (`WEBHOOK_SECRET`) para assinatura HMAC/API key.
- Enviar no payload: `event_id`, `order_id`, `email`, `project_slug`, `plan_code`, `status`.

---

## 3) O que configurar no projeto novo

- Deploy das functions locais:
  - `receive-order`
  - `check-subscription`
- Criar secrets no Supabase do projeto:
  - `WEBHOOK_SECRET`
  - `PROJECT_SLUG`
- Aplicar migração local de `profiles`, `subscriptions`, `webhook_events`.

---

## 4) Contrato do webhook (`receive-order` no projeto)

### Headers obrigatórios

- `x-api-key`: segredo (`WEBHOOK_SECRET`)
- `content-type: application/json`

### Payload mínimo esperado

```json
{
  "event_id": "evt_123",
  "project_slug": "projeto-1",
  "order_id": "ord_123",
  "email": "cliente@email.com",
  "name": "Cliente",
  "amount": 19.0,
  "payment_method": "pix",
  "status": "paid",
  "plan_code": "mensal"
}
```

### Regras aplicadas

- Rejeita se `project_slug` do payload for diferente de `PROJECT_SLUG` do projeto.
- Rejeita se segredo estiver inválido.
- Idempotência por `event_id` e por `order_id`.
- Se usuário não existir, cria usuário automaticamente.
- Upsert de assinatura por `user_id + project_slug`.

---

## 5) Contrato de verificação (`check-subscription` local)

### Como chamar

- Usuário autenticado no projeto.
- Enviar `project_slug` no body.

### Exemplo de request

```json
{
  "project_slug": "projeto-1"
}
```

### Exemplo de response

```json
{
  "subscribed": true,
  "status": "active",
  "project_slug": "projeto-1",
  "plan_code": "mensal",
  "subscription_end": "2026-04-04T10:00:00.000Z"
}
```

### Regra crítica

- Sempre filtra por `auth.uid()` + `project_slug` no banco local.

---

## 6) SQL base (projeto consumidor)

A migração no projeto consumidor cria:

- `public.profiles`
- `public.subscriptions`
- `public.webhook_events`
- Índices de performance
- Constraint `UNIQUE (user_id, project_slug)` em `subscriptions`
- Constraint `UNIQUE (event_id)` e `UNIQUE (order_id)` em `webhook_events`

Isso impede duplicidade e acesso cruzado por projeto.

---

## 7) Checklist rápido para novo projeto

- [ ] Definir `PROJECT_SLUG` único
- [ ] Definir `WEBHOOK_SECRET`
- [ ] Aplicar migração SQL local
- [ ] Deploy `receive-order` local
- [ ] Deploy `check-subscription` local
- [ ] Cadastrar `webhook_url` + segredo no `checkout-hub`
- [ ] Testar compra aprovada
- [ ] Validar bloqueio de acesso cruzado entre projetos

---

## 8) Testes obrigatórios

1. **Compra correta no projeto A**
   - Esperado: `check-subscription` em A retorna `subscribed=true`
2. **Acesso ao projeto B sem compra no B**
   - Esperado: `check-subscription` em B retorna `subscribed=false`
3. **Reenvio do mesmo webhook**
   - Esperado: não duplicar assinatura/evento
4. **Segredo inválido**
   - Esperado: HTTP 401
5. **project_slug divergente**
   - Esperado: HTTP 400

---

## 9) Exemplo de chamada client-side (projeto)

```ts
const { data, error } = await supabase.functions.invoke("check-subscription", {
  body: { project_slug: process.env.NEXT_PUBLIC_PROJECT_SLUG },
})

if (error || !data?.subscribed) {
  // bloquear recurso premium
}
```

---

## 10) Troubleshooting

- **401 Unauthorized**
  - Verifique `WEBHOOK_SECRET` e header `x-api-key`.
- **400 Invalid project_slug**
  - Slug enviado não corresponde ao `PROJECT_SLUG` do projeto.
- **Usuário não criado**
  - Verifique `SUPABASE_SERVICE_ROLE_KEY` nas functions do projeto.
- **Duplicidade de assinatura**
  - Verifique se migração com constraints únicas foi aplicada.

---

## 11) Segurança recomendada

- Não compartilhar `SUPABASE_SERVICE_ROLE_KEY` fora do projeto.
- Rotacionar `WEBHOOK_SECRET` periodicamente.
- Registrar e monitorar `webhook_events`.
- Limitar origem do webhook por IP quando possível (camada extra).
