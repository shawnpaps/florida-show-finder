import { serve } from "@hono/node-server";
import app from "./app.js";
import { Hono } from "hono";
import { Pool } from "pg";

const app = new Hono();
const pool = new Pool();

app.get("/shows", async (c) => {
	const { rows } = await pool.query(`
    SELECT id, headliner, support_act_1, support_act_2, venue, city, show_date::text AS "showDate"
    FROM shows.listings
    WHERE published_at IS NOT NULL
      AND show_date >= (now() AT TIME ZONE 'America/New_York')::date
    ORDER BY show_date, id
  `);

	return c.json({ shows: rows });
});

serve(
	{
		fetch: app.fetch,
		port: 3000,
	},
	(info) => {
		console.log(`Server is running on http://localhost:${info.port}`);
	},
);
