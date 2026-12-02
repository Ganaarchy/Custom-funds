CREATE TABLE "block_trades" (
	"date" date PRIMARY KEY NOT NULL,
	"low" numeric(14, 2) NOT NULL,
	"high" numeric(14, 2) NOT NULL,
	"volume" bigint NOT NULL,
	"value_mnt" numeric(20, 2) NOT NULL,
	"deals" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nav" (
	"date" date PRIMARY KEY NOT NULL,
	"nav" numeric(14, 4) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scrape_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"status" text NOT NULL,
	"source" text NOT NULL,
	"mode" text NOT NULL,
	"attempt" integer DEFAULT 1 NOT NULL,
	"rows_trades" integer DEFAULT 0 NOT NULL,
	"rows_nav" integer DEFAULT 0 NOT NULL,
	"rows_block" integer DEFAULT 0 NOT NULL,
	"latest_date" date,
	"message" text
);
--> statement-breakpoint
CREATE TABLE "trades" (
	"date" date PRIMARY KEY NOT NULL,
	"open" numeric(14, 2) NOT NULL,
	"close" numeric(14, 2) NOT NULL,
	"low" numeric(14, 2) NOT NULL,
	"high" numeric(14, 2) NOT NULL,
	"volume" bigint NOT NULL,
	"value_mnt" numeric(20, 2) NOT NULL,
	"deals" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
