import { sql } from "drizzle-orm"
import {
	boolean,
	check,
	date,
	index,
	integer,
	pgEnum,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core"

const moment = () => timestamp({ withTimezone: true })

// --- Better Auth ---

export const users = pgTable("users", {
	id: text().primaryKey(),
	name: text().notNull(),
	email: text().notNull().unique(),
	emailVerified: boolean().notNull().default(false),
	image: text(),
	createdAt: moment().notNull().defaultNow(),
	updatedAt: moment().notNull().defaultNow(),
})

export const sessions = pgTable("sessions", {
	id: text().primaryKey(),
	userId: text()
		.notNull()
		.references(() => users.id, { onDelete: "cascade" }),
	token: text().notNull().unique(),
	expiresAt: moment().notNull(),
	ipAddress: text(),
	userAgent: text(),
	createdAt: moment().notNull().defaultNow(),
	updatedAt: moment().notNull().defaultNow(),
})

export const accounts = pgTable("accounts", {
	id: text().primaryKey(),
	userId: text()
		.notNull()
		.references(() => users.id, { onDelete: "cascade" }),
	accountId: text().notNull(),
	providerId: text().notNull(),
	accessToken: text(),
	refreshToken: text(),
	accessTokenExpiresAt: moment(),
	refreshTokenExpiresAt: moment(),
	scope: text(),
	idToken: text(),
	password: text(),
	createdAt: moment().notNull().defaultNow(),
	updatedAt: moment().notNull().defaultNow(),
})

export const verifications = pgTable("verifications", {
	id: text().primaryKey(),
	identifier: text().notNull(),
	value: text().notNull(),
	expiresAt: moment().notNull(),
	createdAt: moment().notNull().defaultNow(),
	updatedAt: moment().notNull().defaultNow(),
})

// --- Product ---

export const stores = pgTable("stores", {
	id: uuid().primaryKey().defaultRandom(),
	ownerId: text()
		.notNull()
		.unique()
		.references(() => users.id, { onDelete: "cascade" }),
	timeZone: text().notNull().default("America/Sao_Paulo"),
	// Set only while the store holds the sample data: the day it was built for.
	sampleDay: date(),
	createdAt: moment().notNull().defaultNow(),
})

export const products = pgTable(
	"products",
	{
		id: uuid().primaryKey().defaultRandom(),
		storeId: uuid()
			.notNull()
			.references(() => stores.id, { onDelete: "cascade" }),
		sku: text().notNull(),
		title: text().notNull(),
		shopifyItemId: text(),
		shopifyVariantId: text(),
		leadTimeDays: integer().notNull().default(7),
		coverageDays: integer().notNull().default(30),
		safetyStock: integer(),
		packSize: integer().notNull().default(1),
		// Before this day a missing sale means "unknown", not "zero".
		trackedSince: date().notNull(),
		soldOutSince: date(),
	},
	(table) => [
		uniqueIndex("products_store_item_idx").on(table.storeId, table.shopifyItemId),
		index("products_store_variant_idx").on(table.storeId, table.shopifyVariantId),
		check("products_pack_positive", sql`${table.packSize} > 0`),
	],
)

export const stockLevels = pgTable(
	"stock_levels",
	{
		productId: uuid()
			.notNull()
			.references(() => products.id, { onDelete: "cascade" }),
		locationId: text().notNull(),
		available: integer().notNull(),
		reportedAt: moment().notNull(),
	},
	(table) => [primaryKey({ columns: [table.productId, table.locationId] })],
)

export const salesDaily = pgTable(
	"sales_daily",
	{
		productId: uuid()
			.notNull()
			.references(() => products.id, { onDelete: "cascade" }),
		day: date().notNull(),
		sold: integer().notNull().default(0),
		soldOut: boolean().notNull().default(false),
	},
	(table) => [primaryKey({ columns: [table.productId, table.day] })],
)

export const orderStatus = pgEnum("order_status", [
	"draft",
	"ordered",
	"received",
	"canceled",
])

export const purchaseOrders = pgTable(
	"purchase_orders",
	{
		id: uuid().primaryKey().defaultRandom(),
		productId: uuid()
			.notNull()
			.references(() => products.id, { onDelete: "cascade" }),
		quantity: integer().notNull(),
		status: orderStatus().notNull().default("draft"),
		createdAt: moment().notNull().defaultNow(),
		updatedAt: moment().notNull().defaultNow(),
	},
	(table) => [
		uniqueIndex("purchase_orders_one_draft_idx")
			.on(table.productId)
			.where(sql`${table.status} = 'draft'`),
		index("purchase_orders_product_idx").on(table.productId, table.status),
		check("purchase_orders_quantity_positive", sql`${table.quantity} > 0`),
	],
)

export const shopifyConnections = pgTable("shopify_connections", {
	storeId: uuid()
		.primaryKey()
		.references(() => stores.id, { onDelete: "cascade" }),
	shop: text().notNull().unique(),
	encryptedToken: text().notNull(),
	connectedAt: moment().notNull().defaultNow(),
})

export const webhookDeliveries = pgTable("webhook_deliveries", {
	id: text().primaryKey(),
	receivedAt: moment().notNull().defaultNow(),
})
