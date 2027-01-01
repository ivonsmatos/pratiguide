import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE IF NOT EXISTS "affiliate_providers" (
    "id" serial PRIMARY KEY NOT NULL,
    "provider_id" varchar NOT NULL,
    "name" varchar NOT NULL,
    "status" varchar DEFAULT 'inactive' NOT NULL,
    "allowed_domains_csv" varchar,
    "supported_markets_csv" varchar,
    "api_enabled" boolean DEFAULT false,
    "notes" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE IF NOT EXISTS "affiliate_performance_reports" (
    "id" serial PRIMARY KEY NOT NULL,
    "dedupe_key" varchar NOT NULL,
    "report_date" timestamp(3) with time zone NOT NULL,
    "partner" varchar DEFAULT 'amazon' NOT NULL,
    "marketplace" varchar NOT NULL,
    "tracking_id" varchar NOT NULL,
    "currency" varchar DEFAULT 'BRL' NOT NULL,
    "clicks" numeric DEFAULT 0,
    "orders" numeric DEFAULT 0,
    "items_shipped" numeric DEFAULT 0,
    "items_returned" numeric DEFAULT 0,
    "commissions" numeric DEFAULT 0,
    "adjustments" numeric DEFAULT 0,
    "fx_rate" numeric,
    "commissions_b_r_l" numeric,
    "fx_source" varchar,
    "fx_date" timestamp(3) with time zone,
    "source_file" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE UNIQUE INDEX IF NOT EXISTS "affiliate_providers_provider_id_idx" ON "affiliate_providers" USING btree ("provider_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "affiliate_performance_reports_dedupe_key_idx" ON "affiliate_performance_reports" USING btree ("dedupe_key");
  CREATE INDEX IF NOT EXISTS "affiliate_performance_reports_date_idx" ON "affiliate_performance_reports" USING btree ("report_date");
  CREATE INDEX IF NOT EXISTS "affiliate_performance_reports_partner_idx" ON "affiliate_performance_reports" USING btree ("partner");
  CREATE INDEX IF NOT EXISTS "affiliate_performance_reports_marketplace_idx" ON "affiliate_performance_reports" USING btree ("marketplace");

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "affiliate_providers_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "affiliate_performance_reports_id" integer;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "affiliate_performance_reports_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "affiliate_providers_id";
  DROP TABLE IF EXISTS "affiliate_performance_reports" CASCADE;
  DROP TABLE IF EXISTS "affiliate_providers" CASCADE;
  `)
}
