"use server"

import { createClient } from "@supabase/supabase-js"
import { headers } from "next/headers"
import {
  type CreateOrganizationInput,
  createOrganizationSchema,
  organizationSlugSchema,
} from "@/features/organizations/schema"
import type { Database } from "@/lib/supabase/database.types"
import { createSupabaseServerClient } from "@/lib/supabase/server"

interface CreateOrganizationResult {
  success: boolean
  redirectUrl?: string
  error?: string
}

type OrganizationInsertClient = {
  from(table: "organizations"): {
    insert(values: { name: string; slug: string; owner_user_id: string }): {
      select(columns: "id,slug"): {
        single(): Promise<{
          data: { id: string; slug: string } | null
          error: { message: string } | null
        }>
      }
    }
  }
}

function extractRootDomain(host: string) {
  const withoutPort = host.replace(/:\d+$/, "")

  if (withoutPort === "localhost") {
    return {
      rootDomain: "localhost",
      port: host.includes(":") ? host.split(":")[1] : "3000",
    }
  }

  const configuredRootDomain =
    process.env.ROOT_DOMAIN || process.env.NEXT_PUBLIC_ROOT_DOMAIN

  if (configuredRootDomain) {
    return {
      rootDomain: configuredRootDomain,
      port: host.includes(":") ? host.split(":")[1] : null,
    }
  }

  const parts = withoutPort.split(".").filter(Boolean)
  if (parts.length >= 2) {
    return {
      rootDomain: parts.slice(-2).join("."),
      port: host.includes(":") ? host.split(":")[1] : null,
    }
  }

  return {
    rootDomain: withoutPort,
    port: host.includes(":") ? host.split(":")[1] : null,
  }
}

function buildSubdomainUrl({
  slug,
  protocol,
  host,
}: {
  slug: string
  protocol: string
  host: string
}) {
  const { rootDomain, port } = extractRootDomain(host)

  if (rootDomain === "localhost") {
    return `${protocol}://${slug}.localhost:${port || "3000"}/dashboard`
  }

  const portSuffix = port ? `:${port}` : ""
  return `${protocol}://${slug}.${rootDomain}${portSuffix}/dashboard`
}

export async function createOrganizationAction(
  input: CreateOrganizationInput,
): Promise<CreateOrganizationResult> {
  try {
    const validated = createOrganizationSchema.parse(input)
    const normalizedSlug = organizationSlugSchema.parse(validated.slug)

    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "Usuário não autenticado" }
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return {
        success: false,
        error: "Configuração do Supabase incompleta no servidor",
      }
    }

    const adminSupabase = createClient<Database>(supabaseUrl, serviceRoleKey)

    const { data, error } = await (
      adminSupabase as typeof adminSupabase & OrganizationInsertClient
    )
      .from("organizations")
      .insert({
        name: validated.name,
        slug: normalizedSlug,
        owner_user_id: user.id,
      })
      .select("id,slug")
      .single()

    if (error || !data) {
      if (error?.message.toLowerCase().includes("duplicate key")) {
        return {
          success: false,
          error: "Slug já está em uso. Escolha outro.",
        }
      }

      return {
        success: false,
        error: error?.message || "Falha ao criar organização",
      }
    }

    const headerList = await headers()
    const protocol = headerList.get("x-forwarded-proto") || "https"
    const host = headerList.get("x-forwarded-host") || headerList.get("host")

    if (!host) {
      return {
        success: false,
        error: "Host indisponível para redirecionamento",
      }
    }

    return {
      success: true,
      redirectUrl: buildSubdomainUrl({
        slug: data.slug,
        protocol,
        host,
      }),
    }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Erro inesperado ao criar organização",
    }
  }
}
