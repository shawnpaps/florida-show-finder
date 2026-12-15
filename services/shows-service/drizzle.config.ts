import { defineConfig } from "drizzle-kit";

// Drizzle Kit loads .env before evaluating this config. Generation also works
// without credentials; database commands require PGDATABASE, PGUSER and PGPASSWORD.
export default defineConfig({
	dialect: "postgresql",
	schema: "./src/db/schema.ts",
	out: "./drizzle",
	schemaFilter: ["shows"],
	...(process.env.PGDATABASE ? {
		dbCredentials: {
			host: process.env.PGHOST ?? "127.0.0.1",
			port: Number(process.env.PGPORT ?? "5432"),
			database: process.env.PGDATABASE,
			user: process.env.PGUSER,
			password: process.env.PGPASSWORD,
			// Match the application's PGSSLMODE setting. Enable verified database
			// TLS when the target server supports it.
			ssl: process.env.PGSSLMODE && process.env.PGSSLMODE !== "disable"
				? { rejectUnauthorized: true }
				: false,
		},
	} : {}),
});
