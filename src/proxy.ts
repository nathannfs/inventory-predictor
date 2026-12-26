import { getSessionCookie } from "better-auth/cookies"
import { type NextRequest, NextResponse } from "next/server"

// Only spares a signed-out visitor from a slow answer. The real check runs in
// every page and every action, against the session in the database.
export function proxy(request: NextRequest) {
	if (getSessionCookie(request)) return NextResponse.next()
	return NextResponse.redirect(new URL("/login", request.url))
}

export const config = { matcher: ["/dashboard/:path*"] }
