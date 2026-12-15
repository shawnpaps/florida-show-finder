CREATE TABLE "shows"."listing_likes" (
	"listing_id" integer,
	"visitor_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listing_likes_pkey" PRIMARY KEY("listing_id","visitor_id")
);
--> statement-breakpoint
ALTER TABLE "shows"."listing_likes" ADD CONSTRAINT "listing_likes_listing_id_listings_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "shows"."listings"("id") ON DELETE CASCADE;