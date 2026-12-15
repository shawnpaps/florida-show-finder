import { sql } from "drizzle-orm";
import { db, pool } from "./index.js";

try {
	const [status] = await db.execute<{
		database: string;
		version: string;
		listingsExists: boolean;
	}>(sql`
		SELECT current_database() AS database,
		       current_setting('server_version') AS version,
		       to_regclass('shows.listings') IS NOT NULL AS "listingsExists"
	`, "objects");
	console.log(JSON.stringify(status, null, 2));
} catch (error) {
	// A driver error may include query parameters; keep credentials out of logs.
	const cause = error instanceof Error && error.cause ? error.cause : error;
	const code = cause && typeof cause === "object" && "code" in cause
		? String(cause.code)
		: "CONNECTION_FAILED";
	console.error(`PostgreSQL connection check failed (${code}). Check .env and database network access.`);
	process.exitCode = 1;
} finally {
	await pool.end();
}
