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
    <>
      <a
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-50 focus-visible:rounded-md focus-visible:bg-background focus-visible:px-4 focus-visible:py-2 focus-visible:shadow-lg"
        href="#conteudo"
      >
        Pular para o conteúdo
      </a>
      <main
        className="relative isolate min-h-screen overflow-hidden"
        id="conteudo"
      >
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
            <h1 className="max-w-xl text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl">
              Saber o que vai faltar antes de faltar.
            </h1>
            <p className="max-w-[58ch] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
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
              montada. Cinco deles estão abaixo do ponto de recompra agora.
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
            <h2 className="max-w-[24ch] text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              O erro custa dos dois lados
            </h2>
            <p className="mt-4 max-w-[64ch] text-pretty text-base leading-relaxed text-muted-foreground">
              Comprar demais trava dinheiro na prateleira. Comprar de menos
              perde a venda, e essa não volta depois. A conta que separa uma
              coisa da outra é a mesma para todo produto: quanto sai por dia,
              quanto tempo o fornecedor demora e quanta folga você quer ter.
              Ninguém faz essa conta duzentas vezes por semana, então a decisão
              sai no olho e erra para os dois lados ao mesmo tempo.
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
            <ol className="mt-10 divide-y divide-border">
              {passos.map((passo) => (
                <li
                  key={passo.numero}
                  className="grid grid-cols-[2rem_1fr] gap-5 py-7 first:pt-0 last:pb-0"
                >
                  <span className="pt-1 font-mono text-sm tabular-nums text-muted-foreground">
                    {passo.numero.padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      {passo.titulo}
                    </h3>
                    <p className="mt-1.5 max-w-[62ch] text-pretty leading-relaxed text-muted-foreground">
                      {passo.texto}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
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
    </>
  )
}
