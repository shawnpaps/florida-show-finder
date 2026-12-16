import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { getCookie, setCookie } from "hono/cookie";
import { cors } from "hono/cors";
import { createShow, listShows, setShowLike, type ShowsStore } from "./db/shows.js";
import { validateShow } from "./validation/show.js";

export function createApp(store: ShowsStore = { list: listShows, create: createShow, setLike: setShowLike }) {
	const app = new Hono<{ Variables: { visitorId: string } }>();

	app.use("*", cors({
		origin: ["https://flhcshows.com", "https://www.flhcshows.com"],
		allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
		allowHeaders: ["Content-Type"],
		credentials: true,
	}));

	app.use("*", async (c, next) => {
		let visitorId = getCookie(c, "shows_visitor");
		if (!visitorId || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitorId)) {
			visitorId = randomUUID();
			setCookie(c, "shows_visitor", visitorId, {
				httpOnly: true,
				sameSite: "Lax",
				path: "/",
				maxAge: 365 * 24 * 60 * 60,
				secure: new URL(c.req.url).protocol === "https:" || c.req.header("X-Forwarded-Proto") === "https",
			});
		}
		c.set("visitorId", visitorId);
		c.header("Cache-Control", "no-store");
		await next();
	});

	app.onError((error, c) => {
		console.error("Shows service request failed:", error.name);
		return c.json({ error: "The shows service is unavailable. Please try again." }, 503);
	});

	app.get("/shows", async (c) => c.json({ shows: await store.list(c.get("visitorId")) }));

	app.on(["PUT", "DELETE"], "/shows/:id/like", async (c) => {
		const rawId = c.req.param("id");
		const id = Number(rawId);
		if (!/^[1-9]\d*$/.test(rawId) || !Number.isSafeInteger(id) || id > 2_147_483_647) {
			return c.json({ error: "Choose a valid show." }, 400);
		}
		const show = await store.setLike(id, c.get("visitorId"), c.req.method === "PUT");
		if (!show) return c.json({ error: "Show not found." }, 404);
		return c.json({ show });
	});

	app.post("/shows", bodyLimit({
		maxSize: 64 * 1024,
		onError: (c) => c.json({ error: "Show details must be smaller than 64 KB." }, 413),
	}), async (c) => {
		if (c.req.header("Content-Type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
			return c.json({ error: "Send show details as JSON." }, 415);
		}
		let body: unknown;
		try {
			body = await c.req.json();
		} catch {
			return c.json({ error: "The request contains invalid JSON." }, 400);
		}
		const result = validateShow(body);
		if (!result.success) {
			return c.json({ error: "Please check the show details.", fieldErrors: result.fieldErrors }, 422);
		}
		const show = await store.create(result.data);
		return c.json({ show }, 201);
	});
	return app;
}

export default createApp();
