import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import { env } from "../env"
import * as schema from "./schema"

// The pooler may hand each query to a different session, and a prepared
// statement does not survive that.
const client = postgres(env.DATABASE_URL, { prepare: false })

export const db = drizzle(client, { schema, casing: "snake_case" })
export type Db = typeof db
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0]
export { schema }
