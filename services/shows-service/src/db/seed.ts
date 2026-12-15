import { and, eq, sql } from "drizzle-orm";
import { validateShow, type ShowSubmission } from "../validation/show.js";
import { db, pool } from "./index.js";
import { listings } from "./schema.js";

// Event details supplied in screenshots; public listings confirm dates and images.
// https://www.bandsintown.com/e/109069277-haywire-617-at-skatepark-of-tampa
// https://www.eventbrite.com/e/blood-breath-festival-tickets-2004466679798
const seedShows: ShowSubmission[] = [
	{
		headliner: "Blood & Breath Festival",
		supportingBands: [
			"Heal The Hurt",
			"Unbroken Reign",
			"With Blood Comes Cleansing",
			"Sovereign Strength",
			"Amongst The Giants",
			"What We Seek",
			"Drown The Planet",
			"Identify the Body",
			"Sequoia",
			"Dreaded Dale",
			"To Fight For",
			"American All Stars",
			"Forthteller",
		],
		flyerUrl: "https://cdn.evbuc.com/images/1197399003/2215455424273/1/original.20261106-020914",
		date: "2027-02-20",
		venue: "The Noise Box",
		city: "Brandon",
		state: "FL",
	},
	{
		headliner: "Haywire 617",
		supportingBands: [],
		flyerUrl: "https://is1-ssl.mzstatic.com/image/thumb/Features221/v4/36/2c/da/362cda2e-0a0c-8223-6b61-1a3d01b4facb/mzl.ppfoswdp.jpg/1200x1200bb.jpg",
		date: "2027-02-26",
		venue: "Skatepark Of Tampa",
		city: "Tampa",
		state: "FL",
	},
];

try {
	const result = await db.transaction(async (tx) => {
		// Serialize this seed command so concurrent reruns cannot insert duplicates.
		await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('shows-service:seed'))`);
		const results: { id: number; headliner: string; action: string }[] = [];
		for (const entry of seedShows) {
			const validated = validateShow(entry);
			if (!validated.success) throw new Error(`Invalid seed: ${entry.headliner}`);
			const details = validated.data;
			const [existing] = await tx.select().from(listings).where(and(
				sql`lower(${listings.headliner}) = lower(${details.headliner})`,
				eq(listings.date, details.date),
				sql`lower(${listings.venue}) = lower(${details.venue})`,
				sql`lower(${listings.city}) = lower(${details.city})`,
				sql`lower(${listings.state}) = lower(${details.state})`,
			)).limit(1);
			if (existing) {
				const changed = !existing.publishedAt || (Object.keys(details) as (keyof ShowSubmission)[])
					.some((key) => JSON.stringify(existing[key]) !== JSON.stringify(details[key]));
				if (changed) {
					await tx.update(listings).set({
						...details,
						publishedAt: existing.publishedAt ?? new Date(),
					}).where(eq(listings.id, existing.id));
				}
				results.push({ id: existing.id, headliner: details.headliner, action: changed ? "updated" : "unchanged" });
			} else {
				const [inserted] = await tx.insert(listings).values({
					...details,
					publishedAt: new Date(),
				}).returning({ id: listings.id });
				if (!inserted) throw new Error(`Could not seed: ${details.headliner}`);
				results.push({ ...inserted, headliner: details.headliner, action: "inserted" });
			}
		}
		return results;
	});
	console.log(JSON.stringify({ seeded: result }, null, 2));
} catch (error) {
	console.error("Show seeding failed; the transaction was rolled back.", error instanceof Error ? error.name : "UnknownError");
	process.exitCode = 1;
} finally {
	await pool.end();
}
