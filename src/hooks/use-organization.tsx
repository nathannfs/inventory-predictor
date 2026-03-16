"use client"

import { createContext, type ReactNode, useContext } from "react"
import type { OrganizationContextValue } from "@/lib/organization"

const OrganizationContext = createContext<OrganizationContextValue>({
  orgId: null,
  orgSubdomain: null,
})

export function OrganizationProvider({
  children,
  value,
}: {
  children: ReactNode
  value: OrganizationContextValue
}) {
  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  )
}

export function useOrganization() {
  return useContext(OrganizationContext)
}
