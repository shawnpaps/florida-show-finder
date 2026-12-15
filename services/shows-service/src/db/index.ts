import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

export const pool = new Pool({ connectionTimeoutMillis: 5_000 });

pool.on("error", (error) => {
	console.error("Unexpected PostgreSQL pool error:", error);
});

export const db = drizzle({ client: pool });
