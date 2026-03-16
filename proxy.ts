import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { ORG_ID_HEADER, ORG_SUBDOMAIN_HEADER } from "@/lib/organization"

export const runtime = "nodejs"

const LOCALHOST_DOMAIN = "localhost"

function normalizeHost(hostHeader: string | null): string {
  if (!hostHeader) return ""

  const firstHost = hostHeader.split(",")[0]?.trim().toLowerCase() ?? ""

  return firstHost.replace(/:\d+$/, "")
}

function extractSubdomain(host: string): string | null {
  if (!host) return null

  if (host.endsWith(`.${LOCALHOST_DOMAIN}`)) {
    const raw = host.slice(0, -(LOCALHOST_DOMAIN.length + 1))
    return raw || null
  }

  const hostParts = host.split(".").filter(Boolean)

  if (hostParts.length < 3) return null

  const [subdomain] = hostParts
  if (!subdomain || subdomain === "www") return null

  return subdomain
}

export async function proxy(request: NextRequest) {
  const forwardedHost = request.headers.get("x-forwarded-host")
  const host = normalizeHost(forwardedHost ?? request.headers.get("host"))
  const subdomain = extractSubdomain(host)
  const requestHeaders = new Headers(request.headers)

  if (subdomain) {
    requestHeaders.set(ORG_ID_HEADER, subdomain)
    requestHeaders.set(ORG_SUBDOMAIN_HEADER, subdomain)
  }

  requestHeaders.set("x-pathname", request.nextUrl.pathname)

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
