import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"

import { auth } from "./auth"
import { db } from "./db"
import { storeOf } from "./stock-service"

// The only way a page or an action learns which store it works on. The store
// comes from the signed-in person, never from a header, a URL or a form.
export const currentStore = cache(async () => {
	const session = await auth.api.getSession({ headers: await headers() })
	if (!session) redirect("/login")
	return { user: session.user, store: await storeOf(db, session.user.id) }
})
