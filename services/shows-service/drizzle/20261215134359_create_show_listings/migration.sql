CREATE SCHEMA "shows";
--> statement-breakpoint
CREATE TABLE "shows"."listings" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "shows"."listings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"headliner" text NOT NULL,
	"supporting_bands" text[] DEFAULT '{}'::text[] NOT NULL,
	"flyer_url" text NOT NULL,
	"show_date" date NOT NULL,
	"venue" text NOT NULL,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"published_at" timestamp with time zone
);
