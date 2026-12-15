import { and, asc, eq, gte, isNotNull, sql } from "drizzle-orm";
import type { ShowSubmission } from "../validation/show.js";
import { db } from "./index.js";
import { listingLikes, listings } from "./schema.js";

const publicFields = {
	id: listings.id,
	headliner: listings.headliner,
	supportingBands: listings.supportingBands,
	flyerUrl: listings.flyerUrl,
	date: listings.date,
	venue: listings.venue,
	city: listings.city,
	state: listings.state,
	// Preserve the original date alias for existing consumers.
	showDate: listings.date,
};

export async function listShows(visitorId: string) {
	return db.select({
		...publicFields,
		likeCount: sql<number>`(SELECT count(*)::int FROM ${listingLikes}
			WHERE ${listingLikes.listingId} = ${listings.id})`,
		liked: sql<boolean>`EXISTS (SELECT 1 FROM ${listingLikes}
			WHERE ${listingLikes.listingId} = ${listings.id}
			AND ${listingLikes.visitorId} = ${visitorId}::uuid)`,
	})
		.from(listings)
		.where(and(
			isNotNull(listings.publishedAt),
			gte(listings.date, sql`(now() AT TIME ZONE 'America/New_York')::date`),
		))
		.orderBy(asc(listings.date), asc(listings.id));
}

export async function createShow(details: ShowSubmission) {
	const [show] = await db.insert(listings)
		.values({ ...details, publishedAt: new Date() })
		.returning({ ...publicFields, likeCount: sql<number>`0::int`, liked: sql<boolean>`false` });
	if (!show) throw new Error("The show could not be saved.");
	return show;
}

export async function setShowLike(id: number, visitorId: string, liked: boolean) {
	return db.transaction(async (tx) => {
		// Serialize changes for this listing so duplicate/concurrent requests
		// cannot inflate the count or race an unlike against a like.
		const [show] = await tx.select({ id: listings.id }).from(listings)
			.where(and(eq(listings.id, id), isNotNull(listings.publishedAt)))
			.for("update");
		if (!show) return null;
		if (liked) {
			await tx.insert(listingLikes).values({ listingId: id, visitorId }).onConflictDoNothing();
		} else {
			await tx.delete(listingLikes).where(and(
				eq(listingLikes.listingId, id), eq(listingLikes.visitorId, visitorId),
			));
		}
		const [result] = await tx.select({ likeCount: sql<number>`count(*)::int` })
			.from(listingLikes).where(eq(listingLikes.listingId, id));
		return { id, liked, likeCount: result?.likeCount ?? 0 };
	});
}

export type ShowsStore = {
	list: typeof listShows;
	create: typeof createShow;
	setLike: typeof setShowLike;
};
