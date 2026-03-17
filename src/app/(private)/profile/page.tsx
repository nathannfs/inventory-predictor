import { redirect } from "next/navigation"
import Image from "next/image"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { resolveRequestUser } from "@/lib/supabase/server"
import type { Database } from "@/lib/supabase/database.types"

function getInitials(name: string) {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (words.length === 0) {
    return "U"
  }

  const first = words[0]?.[0] || ""
  const second = words.length > 1 ? words[1]?.[0] || "" : ""

  return `${first}${second}`.toUpperCase() || "U"
}

async function getUserProfile(userId: string) {
  const cookieStore = await cookies()
  const subabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!subabaseUrl || !supabaseAnonKey) {
    return null
  }

  const supabase = createServerClient<Database>(
    subabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {},
      },
    },
  )

  const { data: userProfile } = await supabase
    .from("user_profiles")
    .select("full_name, email, avatar_url")
    .eq("user_id", userId)
    .single()

  return userProfile
}

export default async function ProfilePage() {
  const user = await resolveRequestUser()

  if (!user) {
    redirect("/sign-in")
  }

  const userProfile = await getUserProfile(user.id)

  const name =
    userProfile?.full_name || user.user_metadata?.full_name || "Usuário"
  const email = userProfile?.email || user.email || "email@exemplo.com"
  const avatar = userProfile?.avatar_url || null
  const initials = getInitials(name)

  return (
    <div className="container mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold text-foreground">Perfil</h1>
        <p className="text-muted-foreground">
          Informações básicas da sua conta.
        </p>
      </div>

      <div className="flex items-center gap-4 rounded-md border border-border bg-card p-6">
        <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-base font-semibold text-foreground">
          {avatar ? (
            <Image
              src={avatar}
              alt={name}
              fill
              sizes="64px"
              className="object-cover"
            />
          ) : (
            <span aria-hidden>{initials}</span>
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-foreground">
            {name}
          </p>
          <p className="truncate text-sm text-muted-foreground">{email}</p>
        </div>
      </div>
    </div>
  )
}
