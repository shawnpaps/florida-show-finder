import { sql } from "drizzle-orm";
import { date, integer, pgSchema, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const showsSchema = pgSchema("shows");

export const listings = showsSchema.table("listings", {
	id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
	headliner: text("headliner").notNull(),
	supportingBands: text("supporting_bands")
		.array()
		.notNull()
		.default(sql`'{}'::text[]`),
	flyerUrl: text("flyer_url"),
	date: date("show_date", { mode: "string" }).notNull(),
	venue: text("venue").notNull(),
	city: text("city").notNull(),
	state: text("state").notNull(),
	publishedAt: timestamp("published_at", { withTimezone: true }),
});

export type ShowListing = typeof listings.$inferSelect;
export type NewShowListing = typeof listings.$inferInsert;

export const listingLikes = showsSchema.table("listing_likes", {
	listingId: integer("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
	visitorId: uuid("visitor_id").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.listingId, table.visitorId] })]);
