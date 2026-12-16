import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import type { ShowsStore } from "../src/db/shows.js";
import type { ShowSubmission } from "../src/validation/show.js";

const details: ShowSubmission = {
	headliner: "Test Headliner",
	supportingBands: ["Band One", "Band Two", "Band Three"],
	flyerUrl: "https://example.com/flyer.jpg",
	date: "2028-02-29",
	venue: "The Venue",
	city: "Tampa",
	state: "FL",
};

function setup(overrides: Partial<ShowsStore> = {}) {
	const saved: ShowSubmission[] = [];
	const likes = new Set<string>();
	const app = createApp({
		list: async (visitorId) => [{ ...details, id: 42, showDate: details.date, likeCount: likes.size, liked: likes.has(visitorId) }],
		create: async (input) => {
			saved.push(input);
			return { ...input, id: 42, showDate: input.date, likeCount: 0, liked: false };
		},
		setLike: async (id, visitorId, liked) => {
			if (id !== 42) return null;
			if (liked) likes.add(visitorId);
			else likes.delete(visitorId);
			return { id, liked, likeCount: likes.size };
		},
		...overrides,
	});
	const post = (body: unknown) => app.request("/shows", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	return { app, post, saved };
}

test("creates a normalized show with any number of bands and ignores client-owned IDs/publication fields", async () => {
	const { post, saved } = setup();
	const response = await post({
		...details,
		headliner: "  Test Headliner  ",
		supportingBands: [" Band One ", "Band Two", "", "  ", "Band Three"],
		id: 999,
		publishedAt: "1900-01-01",
		likeCount: 999,
		liked: true,
	});
	assert.equal(response.status, 201);
	assert.deepEqual(saved, [details]);
	assert.deepEqual(await response.json(), { show: { ...details, id: 42, showDate: details.date, likeCount: 0, liked: false } });
});

test("omitted optional bands become an empty array", async () => {
	const { post, saved } = setup();
	const { supportingBands, ...withoutBands } = details;
	assert.equal((await post(withoutBands)).status, 201);
	assert.deepEqual(saved[0]?.supportingBands, []);
});

test("omitted, null, empty and whitespace-only flyers are saved without an image", async () => {
	for (const flyerUrl of [undefined, null, "", "   "]) {
		const { post, saved } = setup();
		const response = await post({ ...details, flyerUrl });
		assert.equal(response.status, 201);
		assert.equal(saved[0]?.flyerUrl, null);
		assert.equal((await response.json()).show.flyerUrl, null);
	}
});

test("invalid fields never reach the database and produce field-specific errors", async () => {
	for (const [field, value] of [
		["headliner", "  "], ["venue", 10], ["city", null], ["state", ""],
		["supportingBands", "Band One"], ["supportingBands", [1]],
		["flyerUrl", "javascript:alert(1)"], ["flyerUrl", "/relative.jpg"], ["flyerUrl", 42],
		["date", "2027-02-29"], ["date", "2028-02-30"], ["date", "0000-01-01"],
		["date", "2028-2-29"], ["date", "2028-02-29T12:00:00Z"],
	] as const) {
		const { post, saved } = setup();
		const response = await post({ ...details, [field]: value });
		assert.equal(response.status, 422, `${field}: ${JSON.stringify(value)}`);
		const body = await response.json();
		assert.equal(typeof body.fieldErrors[field], "string");
		assert.equal(saved.length, 0);
	}
});

test("non-object JSON, malformed JSON, wrong content types, and oversized bodies cannot create listings", async () => {
	const { app, post, saved } = setup();
	for (const body of [null, [], "hello", 42]) assert.equal((await post(body)).status, 422);
	assert.equal((await app.request("/shows", {
		method: "POST", headers: { "Content-Type": "application/json" }, body: "{",
	})).status, 400);
	assert.equal((await app.request("/shows", {
		method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(details),
	})).status, 415);
	assert.equal((await post({ ...details, headliner: "a".repeat(65 * 1024) })).status, 413);
	assert.equal(saved.length, 0);
});

test("listing returns records from the store", async () => {
	const show = { ...details, id: 42, showDate: details.date, likeCount: 0, liked: false };
	const { app } = setup({ list: async () => [show] });
	const response = await app.request("/shows");
	assert.equal(response.status, 200);
	assert.deepEqual(await response.json(), { shows: [show] });
});

test("database failures return JSON without exposing database details", async (t) => {
	t.mock.method(console, "error", () => {});
	const failure = async () => { throw new Error("private SQL, credentials, and database details"); };
	const { app, post } = setup({ list: failure, create: failure, setLike: failure });
	for (const response of [await post(details), await app.request("/shows"), await app.request("/shows/42/like", { method: "PUT" })]) {
		assert.equal(response.status, 503);
		assert.deepEqual(await response.json(), { error: "The shows service is unavailable. Please try again." });
	}
});

test("anonymous likes are idempotent, isolated by browser, and remembered on listing reload", async () => {
	const { app } = setup();
	const first = await app.request("/shows");
	const cookieA = first.headers.get("Set-Cookie")!.split(";")[0]!;
	assert.match(first.headers.get("Set-Cookie")!, /HttpOnly/);
	assert.match(first.headers.get("Set-Cookie")!, /SameSite=Lax/);
	assert.equal(first.headers.get("Cache-Control"), "no-store");
	const second = await app.request("/shows");
	const cookieB = second.headers.get("Set-Cookie")!.split(";")[0]!;
	assert.notEqual(cookieA, cookieB);
	const update = async (cookie: string, method: string) => {
		const response = await app.request("/shows/42/like", { method, headers: { Cookie: cookie } });
		assert.equal(response.status, 200);
		assert.equal(response.headers.get("Set-Cookie"), null);
		return (await response.json()).show;
	};
	assert.deepEqual(await update(cookieA, "PUT"), { id: 42, liked: true, likeCount: 1 });
	assert.deepEqual(await update(cookieA, "PUT"), { id: 42, liked: true, likeCount: 1 });
	assert.deepEqual(await update(cookieB, "PUT"), { id: 42, liked: true, likeCount: 2 });
	assert.deepEqual(await update(cookieA, "DELETE"), { id: 42, liked: false, likeCount: 1 });
	assert.deepEqual(await update(cookieA, "DELETE"), { id: 42, liked: false, likeCount: 1 });
	for (const [cookie, liked] of [[cookieA, false], [cookieB, true]] as const) {
		const response = await app.request("/shows", { headers: { Cookie: cookie } });
		const { shows } = await response.json();
		assert.equal(shows[0].likeCount, 1);
		assert.equal(shows[0].liked, liked);
	}
	assert.deepEqual(await update(cookieB, "DELETE"), { id: 42, liked: false, likeCount: 0 });
	assert.deepEqual(await update(cookieB, "DELETE"), { id: 42, liked: false, likeCount: 0 });
});

test("invalid show IDs are rejected and missing shows cannot be liked", async () => {
	const { app } = setup();
	for (const id of ["0", "-1", "1.5", "abc", "01", "2147483648"]) {
		const response = await app.request(`/shows/${id}/like`, { method: "PUT" });
		assert.equal(response.status, 400, id);
	}
	for (const method of ["PUT", "DELETE"]) {
		const response = await app.request("/shows/999/like", { method });
		assert.equal(response.status, 404);
	}
});

test("malformed visitor cookies are replaced and HTTPS visitor cookies are secure", async () => {
	const { app } = setup();
	const response = await app.request("https://shows.test/shows", {
		headers: { Cookie: "shows_visitor=not-a-uuid" },
	});
	assert.equal(response.status, 200);
	assert.match(response.headers.get("Set-Cookie")!, /Secure/);
	assert.doesNotMatch(response.headers.get("Set-Cookie")!, /not-a-uuid/);
	const { shows } = await response.json();
	assert.equal(shows[0].liked, false);
});

test("production frontend origins can list and like shows with the same visitor cookie", async () => {
	for (const origin of ["https://flhcshows.com", "https://www.flhcshows.com"]) {
		const { app } = setup();
		const first = await app.request("https://api.flhcshows.com/shows", { headers: { Origin: origin } });
		assert.equal(first.status, 200);
		assert.equal(first.headers.get("Access-Control-Allow-Origin"), origin);
		assert.equal(first.headers.get("Access-Control-Allow-Credentials"), "true");
		assert.match(first.headers.get("Vary")!, /Origin/);
		assert.match(first.headers.get("Set-Cookie")!, /Secure/);
		const cookie = first.headers.get("Set-Cookie")!.split(";")[0]!;
		const headers = { Origin: origin, Cookie: cookie };
		const liked = await app.request("https://api.flhcshows.com/shows/42/like", { method: "PUT", headers });
		assert.equal(liked.status, 200);
		assert.equal(liked.headers.get("Access-Control-Allow-Origin"), origin);
		assert.equal((await liked.json()).show.liked, true);
		const reloaded = await app.request("https://api.flhcshows.com/shows", { headers });
		assert.equal((await reloaded.json()).shows[0].liked, true);
	}
});

test("CORS preflights allow submissions and likes only for the production frontend origins", async () => {
	const unexpected = async () => { throw new Error("Preflights must not call the database"); };
	const { app } = setup({ list: unexpected, create: unexpected, setLike: unexpected });
	for (const origin of ["https://flhcshows.com", "https://www.flhcshows.com"]) {
		for (const method of ["POST", "PUT", "DELETE"]) {
			const response = await app.request("https://api.flhcshows.com/shows", {
				method: "OPTIONS",
				headers: { Origin: origin, "Access-Control-Request-Method": method, "Access-Control-Request-Headers": "content-type" },
			});
			assert.equal(response.status, 204);
			assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
			assert.equal(response.headers.get("Access-Control-Allow-Credentials"), "true");
			assert.ok(response.headers.get("Access-Control-Allow-Methods")!.split(",").includes(method));
			assert.equal(response.headers.get("Access-Control-Allow-Headers")!.toLowerCase(), "content-type");
			assert.equal(response.headers.get("Set-Cookie"), null);
		}
	}
	for (const origin of ["https://unrelated.example", "https://flhcshows.com.unrelated.example", "null"]) {
		const response = await app.request("https://api.flhcshows.com/shows", {
			method: "OPTIONS",
			headers: { Origin: origin, "Access-Control-Request-Method": "POST" },
		});
		assert.equal(response.headers.get("Access-Control-Allow-Origin"), null);
	}
});
