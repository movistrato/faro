CREATE TABLE "stripe_webhook_events" (
	"event_id" text PRIMARY KEY NOT NULL,
	"attempted_at" timestamp DEFAULT now() NOT NULL,
	"processed_at" timestamp
);