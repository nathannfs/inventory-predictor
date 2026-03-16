"use client"

import { createBrowserClient } from "@supabase/ssr"
import { useOrganization } from "@/hooks/use-organization"
import {
  buildOrganizationHeaders,
  type OrganizationContextValue,
} from "@/lib/organization"
import type { Database } from "@/lib/supabase/database.types"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

function readOrganizationFromDom(): OrganizationContextValue {
  if (typeof document === "undefined") {
    return {
      orgId: null,
      orgSubdomain: null,
    }
  }

  return {
    orgId: document.body.dataset.orgId ?? null,
    orgSubdomain: document.body.dataset.orgSubdomain ?? null,
  }
}

export function createSupabaseBrowserClient(
  organization: OrganizationContextValue = readOrganizationFromDom(),
) {
  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: buildOrganizationHeaders(organization),
    },
  })
}

export function useSupabaseBrowserClient() {
  const organization = useOrganization()

  return createSupabaseBrowserClient(organization)
}
