"use client"

import { useEffect, useState } from "react"
import { ProfileMenu } from "@/components/layout/profile-menu"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/database.types"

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
            name: userProfile.full_name?.trim() || userName?.trim() || "Usuário",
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
      <ProfileMenu
        collapsed={collapsed}
        name="Carregando..."
        email=""
        avatar={null}
      />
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
