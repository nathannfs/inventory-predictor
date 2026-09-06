import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "Inventory Predictor",
  description:
    "Lê o estoque e o histórico de venda da loja, calcula o ponto de recompra de cada produto e diz o que comprar antes de faltar.",
}

const passos = [
  {
    numero: "1",
    titulo: "Lê o que já aconteceu",
    texto:
      "Noventa dias de venda de cada produto viram um número só: quantas unidades saem por dia.",
  },
  {
    numero: "2",
    titulo: "Calcula o ponto de recompra",
    texto:
      "Velocidade de venda vezes o prazo do fornecedor, mais o estoque de segurança. Abaixo desse número, o produto entra na lista.",
  },
  {
    numero: "3",
    titulo: "Diz quanto comprar",
    texto:
      "A sugestão sai com a quantidade, e o ajuste pode ficar agendado para a data em que faz sentido.",
  },
]

const numeros = [
  { valor: "12", rotulo: "produtos na loja de exemplo" },
  { valor: "90", rotulo: "dias de venda no histórico" },
  { valor: "5", rotulo: "abaixo do ponto de recompra" },
]

const porBaixo = [
  {
    titulo: "Cada loja isolada no banco",
    texto:
      "A separação entre lojas fica no banco, em Row Level Security, e não na interface. Uma consulta mal escrita não devolve a loja do vizinho.",
  },
  {
    titulo: "Estoque vindo da Shopify",
    texto:
      "Conexão por OAuth, lendo produtos, inventário e pedidos. A loja de exemplo usa os mesmos campos, com dado semeado.",
  },
  {
    titulo: "Banco próprio, sem hibernar",
    texto:
      "Supabase hospedado em servidor próprio, porque o plano gratuito pausa um projeto depois de uma semana sem acesso.",
  },
]

export default function PublicHomePage() {
  return (
    <main className="relative isolate min-h-screen overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-[70vh]"
        style={{
          backgroundImage:
            "radial-gradient(55% 55% at 10% 0%, color-mix(in srgb, var(--primary) 22%, transparent), transparent 70%), radial-gradient(45% 45% at 90% 20%, color-mix(in srgb, var(--accent) 15%, transparent), transparent 70%)",
        }}
      />

      <section className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-28">
        <div className="space-y-6">
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Inventory Predictor
          </p>
          <h1 className="max-w-xl text-4xl font-semibold leading-[1.1] text-foreground sm:text-5xl">
            Saber o que vai faltar antes de faltar.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            A plataforma lê o estoque da loja e o histórico de venda, e mostra
            o que precisa ser comprado antes de faltar.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/sign-in" prefetch>
                Abrir a demonstração
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="#como-funciona">Ver como funciona</Link>
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-card-foreground">
            Entrar na demonstração
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Uma loja de roupa com doze produtos e três meses de venda já está
            montada. Nada aqui é dado real.
          </p>

          <dl className="mt-5 space-y-3 rounded-lg bg-muted/40 p-4 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="font-mono text-foreground">
                visitante@nathannfs.com
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-muted-foreground">Senha</dt>
              <dd className="font-mono text-foreground">estoque2026</dd>
            </div>
          </dl>

          <Button asChild className="mt-5 w-full">
            <Link href="/sign-in" prefetch>
              Ir para a entrada
            </Link>
          </Button>
        </div>
      </section>

      <section className="relative z-10 border-t border-border bg-card/40">
        <div className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="max-w-2xl text-2xl font-semibold text-foreground sm:text-3xl">
            O erro custa dos dois lados
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Comprar demais trava dinheiro na prateleira. Comprar de menos
            perde a venda, e essa não volta depois. A conta que separa uma coisa
            da outra é a mesma para todo produto: quanto sai por dia, quanto
            tempo o fornecedor demora e quanta folga você quer ter. Ninguém faz
            essa conta duzentas vezes por semana, então a decisão sai no olho e
            erra para os dois lados ao mesmo tempo.
          </p>
        </div>
      </section>

      <section
        id="como-funciona"
        className="relative z-10 border-t border-border"
      >
        <div className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
            Como funciona
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {passos.map((passo) => (
              <div
                key={passo.numero}
                className="rounded-xl border border-border bg-card p-6"
              >
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-muted text-sm font-medium text-foreground">
                  {passo.numero}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-card-foreground">
                  {passo.titulo}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {passo.texto}
                </p>
              </div>
            ))}
          </div>

          <dl className="mt-12 grid gap-6 rounded-xl border border-border bg-card p-8 sm:grid-cols-3">
            {numeros.map((numero) => (
              <div key={numero.rotulo}>
                <dt className="text-3xl font-semibold text-foreground">
                  {numero.valor}
                </dt>
                <dd className="mt-1 text-sm text-muted-foreground">
                  {numero.rotulo}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="relative z-10 border-t border-border bg-card/40">
        <div className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
            Por baixo
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {porBaixo.map((item) => (
              <div key={item.titulo}>
                <h3 className="text-base font-semibold text-foreground">
                  {item.titulo}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.texto}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm text-muted-foreground">
          <span>
            Peça de portfólio. Os produtos, as vendas e a loja são inventados.
          </span>
          <a
            className="font-medium text-foreground underline-offset-4 hover:underline"
            href="https://www.nathannfs.com"
            rel="noreferrer noopener"
            target="_blank"
          >
            nathannfs.com
          </a>
        </div>
      </footer>
    </main>
  )
}
