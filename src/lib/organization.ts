export const ORG_ID_HEADER = "x-organization-id"
export const ORG_SUBDOMAIN_HEADER = "x-org-subdomain"
export const LEGACY_ORG_ID_HEADER = "x-org-id"

export interface OrganizationContextValue {
  orgId: string | null
  orgSubdomain: string | null
}

export function buildOrganizationHeaders({
  orgId,
  orgSubdomain,
}: OrganizationContextValue): Record<string, string> {
  const headers: Record<string, string> = {}

  if (orgSubdomain) {
    headers[ORG_SUBDOMAIN_HEADER] = orgSubdomain
  }

  if (orgId) {
    headers[ORG_ID_HEADER] = orgId
    // Keep legacy compatibility with SQL helpers that still read x-org-id.
    headers[LEGACY_ORG_ID_HEADER] = orgId
  }

  return headers
}
