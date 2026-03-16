import { createServerClient } from "@supabase/ssr"
import { cookies, headers } from "next/headers"
import { cache } from "react"
import {
  buildOrganizationHeaders,
  ORG_ID_HEADER,
  ORG_SUBDOMAIN_HEADER,
  type OrganizationContextValue,
} from "@/lib/organization"
import type { Database } from "@/lib/supabase/database.types"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

type ResolveOrgRpcClient = {
  rpc(
    fn: "resolve_org_id_by_slug",
    args: { org_slug: string },
  ): Promise<{
    data: string | null
    error: { message: string } | null
  }>
}

type MembershipClient = {
  from(table: "organization_members"): {
    select(columns: "organization_id,role"): {
      eq(
        column: "user_id",
        value: string,
      ): {
        order(
          column: "created_at",
          options: { ascending: boolean },
        ): {
          limit(value: number): Promise<{
            data: Array<{ organization_id: string; role: string }> | null
            error: { message: string } | null
          }>
        }
      }
    }
  }
}

type OrganizationByIdClient = {
  from(table: "organizations"): {
    select(columns: "slug"): {
      eq(
        column: "id",
        value: string,
      ): {
        maybeSingle(): Promise<{
          data: { slug: string } | null
          error: { message: string } | null
        }>
      }
    }
  }
}

export const resolveRequestUser = cache(async () => {
  const supabase = await createBaseServerClient({
    orgId: null,
    orgSubdomain: null,
  })

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error) {
    // Gracefully degrade on temporary Auth API limits.
    if ((error as { status?: number; code?: string }).status === 429) {
      return null
    }
    return null
  }

  return user
})

async function resolveFallbackOrganizationForUser(
  supabase: Awaited<ReturnType<typeof createBaseServerClient>>,
  userId: string | null,
): Promise<OrganizationContextValue> {
  if (!userId) {
    return {
      orgId: null,
      orgSubdomain: null,
    }
  }

  const { data: memberships, error: membershipsError } = await (
    supabase as typeof supabase & MembershipClient
  )
    .from("organization_members")
    .select("organization_id,role")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)

  if (membershipsError || !memberships || memberships.length === 0) {
    return {
      orgId: null,
      orgSubdomain: null,
    }
  }

  const orgId = memberships[0].organization_id
  const { data: organizationData } = await (
    supabase as typeof supabase & OrganizationByIdClient
  )
    .from("organizations")
    .select("slug")
    .eq("id", orgId)
    .maybeSingle()

  return {
    orgId,
    orgSubdomain: organizationData?.slug || null,
  }
}

async function createBaseServerClient(organization: OrganizationContextValue) {
  const cookieStore = await cookies()

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: buildOrganizationHeaders(organization),
    },
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll() {},
    },
  })
}

export const resolveRequestOrganization = cache(
  async (): Promise<OrganizationContextValue> => {
    const requestHeaders = await headers()
    const orgIdentifier = requestHeaders.get(ORG_ID_HEADER)
    const orgSubdomain = requestHeaders.get(ORG_SUBDOMAIN_HEADER)

    const fallbackClient = await createBaseServerClient({
      orgId: null,
      orgSubdomain: null,
    })
    const requestUser = await resolveRequestUser()
    const requestUserId = requestUser?.id || null

    if (!orgIdentifier && !orgSubdomain) {
      return resolveFallbackOrganizationForUser(fallbackClient, requestUserId)
    }

    // Prefer organization id header when proxy extracted it from host.
    if (orgIdentifier) {
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          orgIdentifier,
        )

      if (isUuid) {
        return {
          orgId: orgIdentifier,
          orgSubdomain: orgSubdomain || null,
        }
      }

      const { data: orgFromIdentifier, error: identifierError } = await (
        fallbackClient as typeof fallbackClient & ResolveOrgRpcClient
      ).rpc("resolve_org_id_by_slug", {
        org_slug: orgIdentifier,
      })

      if (!identifierError && orgFromIdentifier) {
        return {
          orgId: orgFromIdentifier,
          orgSubdomain: orgIdentifier,
        }
      }
    }

    if (!orgSubdomain) {
      return resolveFallbackOrganizationForUser(fallbackClient, requestUserId)
    }

    const supabase = await createBaseServerClient({
      orgId: null,
      orgSubdomain,
    })

    const { data, error } = await (
      supabase as typeof supabase & ResolveOrgRpcClient
    ).rpc("resolve_org_id_by_slug", {
      org_slug: orgSubdomain,
    })

    if (error || !data) {
      return resolveFallbackOrganizationForUser(fallbackClient, requestUserId)
    }

    return {
      orgId: data,
      orgSubdomain,
    }
  },
)

export async function createSupabaseServerClient() {
  const organization = await resolveRequestOrganization()

  return createBaseServerClient(organization)
}
