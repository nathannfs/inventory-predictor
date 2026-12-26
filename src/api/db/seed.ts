import { eq } from "drizzle-orm"

import { auth } from "../auth"
import { env } from "../env"
import { loadSample } from "../sample"
import { storeOf } from "../stock-service"
import { db } from "./index"
import { users } from "./schema"

import { dayIn } from "@/lib/dates"

async function main() {
	if (!env.DEMO_EMAIL || !env.DEMO_PASSWORD) {
		throw new Error("set DEMO_EMAIL and DEMO_PASSWORD before seeding")
	}
	const [existing] = await db
		.select({ id: users.id })
		.from(users)
		.where(eq(users.email, env.DEMO_EMAIL))

	// Goes through Better Auth so the password gets the hash that signing in checks.
	const userId =
		existing?.id ??
		(
			await auth.api.signUpEmail({
				body: { email: env.DEMO_EMAIL, password: env.DEMO_PASSWORD, name: "Visitante" },
			})
		).user.id

	const store = await storeOf(db, userId)
	const built = await loadSample(db, store.id, dayIn(store.timeZone))
	console.info(built ? "sample store ready" : "sample store was already up to date")
}

main()
	.then(() => process.exit(0))
	.catch((error) => {
		console.error(error)
		process.exit(1)
	})
