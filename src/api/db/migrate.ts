import { migrate } from "drizzle-orm/postgres-js/migrator"

import { db } from "./index"

migrate(db, { migrationsFolder: "./src/api/db/migrations" })
	.then(() => {
		console.info("database is up to date")
		process.exit(0)
	})
	.catch((error) => {
		console.error(error)
		process.exit(1)
	})
