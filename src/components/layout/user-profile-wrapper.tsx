"use client"

import { Loader2 } from "lucide-react"
import { useEffect, useState } from "react"
import { ProfileMenu } from "@/components/layout/profile-menu"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

interface UserProfile {
  name: string
  email: string
  avatar: string | null
}

export function UserProfileWrapper({
  collapsed,
  userId,
  userName,
  userEmail,
}: {
  collapsed: boolean
  userId?: string
  userName?: string | null
  userEmail: string | undefined
}) {
  const [profile, setProfile] = useState<UserProfile>({
    name: userName?.trim() || "Usuário",
    email: userEmail || "email@exemplo.com",
    avatar: null,
  })
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    async function loadProfile() {
      setIsLoading(true)

      try {
        if (!userId) {
          return
        }

        const supabase = createSupabaseBrowserClient()

        const { data: userProfile, error } = await supabase
          .from("user_profiles")
          .select("full_name, email, avatar_url")
          .eq("user_id", userId)
          .maybeSingle()

        if (error || !userProfile) {
          setProfile({
            name: userName?.trim() || "Usuário",
            email: userEmail || "email@exemplo.com",
            avatar: null,
          })
        } else {
          setProfile({
            name:
              userProfile.full_name?.trim() || userName?.trim() || "Usuário",
            email: userProfile.email || userEmail || "email@exemplo.com",
            avatar: userProfile.avatar_url || null,
          })
        }
      } catch (err) {
        console.error("Erro ao carregar perfil do usuário:", err)
        setProfile({
          name: userName?.trim() || "Usuário",
          email: userEmail || "email@exemplo.com",
          avatar: null,
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadProfile()
  }, [userEmail, userId, userName])

  if (isLoading) {
    return (
      <div
        className={`flex w-full items-center gap-3 rounded-md px-3 py-2 ${
          collapsed ? "justify-center" : ""
        }`}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-muted">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
        {!collapsed ? (
          <div className="min-w-0 space-y-1">
            <div className="h-3 w-24 animate-pulse rounded bg-muted" />
            <div className="h-2.5 w-32 animate-pulse rounded bg-muted" />
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <ProfileMenu
      collapsed={collapsed}
      name={profile.name}
      email={profile.email}
      avatar={profile.avatar}
    />
  )
}
