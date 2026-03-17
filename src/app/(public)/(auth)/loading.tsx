import { Loader2 } from "lucide-react"

export default function AuthLoading() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center px-6 py-16">
      <div className="flex items-center gap-3 rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    </main>
  )
}
