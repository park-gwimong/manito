ALTER TABLE "events" ADD COLUMN "rules_version" integer DEFAULT 2 NOT NULL;--> statement-breakpoint
UPDATE "events" SET "rules_version" = 1 WHERE "status" IN ('closed', 'revealed');--> statement-breakpoint
ALTER TABLE "secret_deeds" ADD COLUMN "receiver_id" uuid;--> statement-breakpoint
ALTER TABLE "secret_deeds" ADD COLUMN "assigned" boolean;--> statement-breakpoint
UPDATE "secret_deeds" AS d SET "receiver_id" = a."receiver_id", "assigned" = true
FROM "assignments" AS a WHERE d."event_id" = a."event_id" AND d."giver_id" = a."giver_id";--> statement-breakpoint
ALTER TABLE "secret_deeds" ALTER COLUMN "receiver_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "secret_deeds" ALTER COLUMN "assigned" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "secret_deeds" ADD CONSTRAINT "secret_deeds_receiver_id_participants_id_fk" FOREIGN KEY ("receiver_id") REFERENCES "public"."participants"("id") ON DELETE cascade ON UPDATE no action;
