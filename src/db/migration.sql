CREATE TABLE IF NOT EXISTS "practice_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"prompt" text NOT NULL,
	"prompt_data" text,
	"user_input" text,
	"audio_url" text,
	"feedback" text,
	"score" integer,
	"created_at" timestamp DEFAULT now()
);

-- ===== FEED ALGORITHM — Category preference weights per user =====
CREATE TABLE IF NOT EXISTS "feed_category_weights" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL REFERENCES "user_progress"("user_id") ON DELETE CASCADE,
	"category" text NOT NULL,
	"weight" integer NOT NULL DEFAULT 0,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "fcw_user_category_unique" UNIQUE("user_id", "category")
);

-- ===== FEED ALGORITHM — Performance indexes on knowledge_posts =====
CREATE INDEX IF NOT EXISTS "idx_kp_lang_level" ON "knowledge_posts"("target_language", "cefr_level");
CREATE INDEX IF NOT EXISTS "idx_kp_status" ON "knowledge_posts"("status");
CREATE INDEX IF NOT EXISTS "idx_kp_category" ON "knowledge_posts"("category");

-- Unique constraint on user_read_history to prevent duplicates
DELETE FROM "user_read_history" WHERE "ctid" NOT IN (
  SELECT MIN("ctid") FROM "user_read_history" GROUP BY "user_id", "post_id"
);
ALTER TABLE "user_read_history" ADD CONSTRAINT "urh_user_post_unique" UNIQUE("user_id", "post_id");
