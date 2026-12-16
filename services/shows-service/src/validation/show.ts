export interface ShowSubmission {
	headliner: string;
	supportingBands: string[];
	flyerUrl: string | null;
	date: string;
	venue: string;
	city: string;
	state: string;
}

type FieldErrors = Partial<Record<keyof ShowSubmission, string>>;

export function validateShow(value: unknown):
	| { success: true; data: ShowSubmission }
	| { success: false; fieldErrors: FieldErrors } {
	const input = value && typeof value === "object" && !Array.isArray(value)
		? value as Record<string, unknown>
		: {};
	const fieldErrors: FieldErrors = {};
	const text = (key: keyof ShowSubmission) => {
		const field = input[key];
		return typeof field === "string" ? field.trim() : "";
	};
	const data: ShowSubmission = {
		headliner: text("headliner"),
		supportingBands: [],
		flyerUrl: text("flyerUrl") || null,
		date: text("date"),
		venue: text("venue"),
		city: text("city"),
		state: text("state"),
	};
	for (const field of ["headliner", "venue", "city", "state"] as const) {
		if (!data[field]) fieldErrors[field] = "This field is required.";
	}
	const bands = input.supportingBands ?? [];
	if (!Array.isArray(bands) || bands.some((band) => typeof band !== "string")) {
		fieldErrors.supportingBands = "Enter supporting bands as a list of names.";
	} else {
		data.supportingBands = bands.map((band: string) => band.trim()).filter(Boolean);
	}
	if (input.flyerUrl != null && typeof input.flyerUrl !== "string") {
		fieldErrors.flyerUrl = "Enter a full image URL starting with https:// or http://.";
	} else if (data.flyerUrl) {
		try {
			const url = new URL(data.flyerUrl);
			if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Invalid protocol");
		} catch {
			fieldErrors.flyerUrl = "Enter a full image URL starting with https:// or http://.";
		}
	}
	const parsedDate = new Date(`${data.date}T00:00:00Z`);
	if (
		!/^\d{4}-\d{2}-\d{2}$/.test(data.date)
		|| data.date.startsWith("0000-")
		|| Number.isNaN(parsedDate.getTime())
		|| parsedDate.toISOString().slice(0, 10) !== data.date
	) {
		fieldErrors.date = "Choose a valid show date.";
	}
	return Object.keys(fieldErrors).length
		? { success: false, fieldErrors }
		: { success: true, data };
}
