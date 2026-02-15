import Link from "next/link"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Button } from "@/components/ui/button"

const highlights = [
  {
    title: "Features by design",
    description:
      "Every module lives inside its own feature folder for scale and clarity.",
  },
  {
    title: "Type-safe flows",
    description:
      "Strong typing and Zod schemas keep actions consistent end to end.",
  },
  {
    title: "UI you control",
    description:
      "Composable, accessible components built with tailwind-variants.",
  },
]

export default function PublicHomePage() {
  return (
    <main className="relative isolate min-h-screen overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(60% 60% at 10% 10%, color-mix(in srgb, var(--primary) 18%, transparent), transparent 70%), radial-gradient(40% 40% at 90% 20%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%)",
        }}
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 pt-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-card text-sm font-semibold">
            TS
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground">
              Template SaaS
            </span>
            <span className="text-xs text-muted-foreground">
              Next.js + Supabase + React Query
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Button asChild variant="outline" size="sm">
            <Link href="/sign-in" prefetch>
              Entrar
            </Link>
          </Button>
        </div>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 pb-16 pt-20">
        <div className="flex flex-col gap-6">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Estrutura pronta para escalar
          </p>
          <h1 className="max-w-2xl text-4xl font-semibold leading-tight text-foreground sm:text-5xl">
            Construa seu SaaS mais rapido com um template opinativo e flexivel.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Layout, componentes, utilitarios e padroes de arquitetura ja
            alinhados para voce focar nas features do produto.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/sign-up" prefetch>
                Comecar agora
              </Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link href="/docs" prefetch>
                Ver documentacao
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((item) => (
            <article
              key={item.title}
              className="flex flex-col gap-3 rounded-md border border-border bg-card/60 p-6 shadow-sm backdrop-blur"
            >
              <h2 className="text-lg font-semibold text-foreground">
                {item.title}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
