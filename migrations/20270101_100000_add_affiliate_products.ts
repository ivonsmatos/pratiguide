import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    CREATE TYPE "public"."enum_affiliate_products_recommendation_type" AS ENUM('product', 'search', 'category');
  EXCEPTION WHEN duplicate_object THEN null; END $$;

  DO $$ BEGIN
    CREATE TYPE "public"."enum_affiliate_products_validation_status" AS ENUM('validated', 'pending_validation', 'invalid');
  EXCEPTION WHEN duplicate_object THEN null; END $$;

  DO $$ BEGIN
    CREATE TYPE "public"."enum_affiliate_products_link_source" AS ENUM('sitestripe', 'official_catalog', 'creators_api');
  EXCEPTION WHEN duplicate_object THEN null; END $$;

  DO $$ BEGIN
    CREATE TYPE "public"."enum_affiliate_products_category" AS ENUM(
      'nas_hdd', 'ssd_nvme', 'nas_enclosure', 'raid_controller', 'ups',
      'backup_drive', 'networking', 'mini_pc', 'raspberry_pi', 'smart_home',
      'security_key', 'power_energy', 'dev_accessories', 'hardware_general'
    );
  EXCEPTION WHEN duplicate_object THEN null; END $$;

  DO $$ BEGIN
    CREATE TYPE "public"."enum_affiliate_products_markets" AS ENUM('BR', 'US');
  EXCEPTION WHEN duplicate_object THEN null; END $$;

  DO $$ BEGIN
    CREATE TYPE "public"."enum_affiliate_products_related_tools" AS ENUM(
      'nas-raid', 'homelab-power', 'backup-321', 'ups-sizing', 'zigbee-mesh'
    );
  EXCEPTION WHEN duplicate_object THEN null; END $$;

  CREATE TABLE IF NOT EXISTS "affiliate_products" (
    "id" serial PRIMARY KEY NOT NULL,
    "internal_id" varchar NOT NULL,
    "recommendation_type" "enum_affiliate_products_recommendation_type" DEFAULT 'search' NOT NULL,
    "category" "enum_affiliate_products_category" NOT NULL,
    "validation_status" "enum_affiliate_products_validation_status" DEFAULT 'pending_validation' NOT NULL,
    "link_source" "enum_affiliate_products_link_source" DEFAULT 'official_catalog' NOT NULL,
    "validated_at" timestamp(3) with time zone,
    "priority" numeric DEFAULT 10,
    "active" boolean DEFAULT true,
    "availability_confirmed" boolean DEFAULT true,
    "asin_b_r" varchar,
    "asin_u_s" varchar,
    "official_url_b_r" varchar,
    "official_url_u_s" varchar,
    "authorized_image_url" varchar,
    "related_categories_csv" varchar,
    "related_article_slugs_csv" varchar,
    "keywords_csv" varchar,
    "criteria" jsonb,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE IF NOT EXISTS "affiliate_products_locales" (
    "name" varchar NOT NULL,
    "search_term" varchar,
    "description" varchar NOT NULL,
    "technical_justification" varchar NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE IF NOT EXISTS "affiliate_products_markets" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "enum_affiliate_products_markets",
    "id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE IF NOT EXISTS "affiliate_products_related_tools" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "enum_affiliate_products_related_tools",
    "id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE IF NOT EXISTS "content_affiliate_relations" (
    "id" serial PRIMARY KEY NOT NULL,
    "relation_key" varchar NOT NULL,
    "content_type" varchar DEFAULT 'article' NOT NULL,
    "content_id" varchar NOT NULL,
    "content_slug" varchar,
    "product_internal_id" varchar NOT NULL,
    "recommendation_type" varchar DEFAULT 'search' NOT NULL,
    "relevance_score" numeric NOT NULL,
    "status" varchar DEFAULT 'pending_review' NOT NULL,
    "placement" varchar DEFAULT 'post-content' NOT NULL,
    "batch_id" varchar,
    "matched_signals" jsonb,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE IF NOT EXISTS "affiliate_processing_logs" (
    "id" serial PRIMARY KEY NOT NULL,
    "batch_id" varchar NOT NULL,
    "mode" varchar DEFAULT 'dry_run' NOT NULL,
    "status" varchar DEFAULT 'completed' NOT NULL,
    "articles_analyzed" numeric DEFAULT 0,
    "articles_monetized" numeric DEFAULT 0,
    "pending_count" numeric DEFAULT 0,
    "error_count" numeric DEFAULT 0,
    "checkpoint_cursor" varchar,
    "summary" jsonb,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE IF NOT EXISTS "affiliate_settings" (
    "id" serial PRIMARY KEY NOT NULL,
    "enabled" boolean DEFAULT true,
    "auto_publish_enabled" boolean DEFAULT true,
    "processing_paused" boolean DEFAULT false,
    "auto_publish_min_score" numeric DEFAULT 85,
    "review_min_score" numeric DEFAULT 70,
    "max_recommendations_per_article" numeric DEFAULT 3,
    "disabled_categories_csv" varchar DEFAULT 'genealogia-historia-da-familia, meliponicultura-abelhas-sem-ferrao',
    "enabled_global_markets_csv" varchar DEFAULT 'US',
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  DO $$ BEGIN
    ALTER TABLE "affiliate_products_locales" ADD CONSTRAINT "affiliate_products_locales_parent_id_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."affiliate_products"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;

  DO $$ BEGIN
    ALTER TABLE "affiliate_products_markets" ADD CONSTRAINT "affiliate_products_markets_parent_fk"
      FOREIGN KEY ("parent_id") REFERENCES "public"."affiliate_products"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;

  DO $$ BEGIN
    ALTER TABLE "affiliate_products_related_tools" ADD CONSTRAINT "affiliate_products_related_tools_parent_fk"
      FOREIGN KEY ("parent_id") REFERENCES "public"."affiliate_products"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;

  CREATE UNIQUE INDEX IF NOT EXISTS "affiliate_products_internal_id_idx" ON "affiliate_products" USING btree ("internal_id");
  CREATE INDEX IF NOT EXISTS "affiliate_products_category_idx" ON "affiliate_products" USING btree ("category");
  CREATE INDEX IF NOT EXISTS "affiliate_products_active_idx" ON "affiliate_products" USING btree ("active");
  CREATE INDEX IF NOT EXISTS "affiliate_products_validation_idx" ON "affiliate_products" USING btree ("validation_status");
  CREATE UNIQUE INDEX IF NOT EXISTS "affiliate_products_locales_locale_parent_id_unique" ON "affiliate_products_locales" USING btree ("_locale","_parent_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "content_affiliate_relations_key_idx" ON "content_affiliate_relations" USING btree ("relation_key");
  CREATE INDEX IF NOT EXISTS "content_affiliate_relations_content_idx" ON "content_affiliate_relations" USING btree ("content_id");
  CREATE INDEX IF NOT EXISTS "content_affiliate_relations_status_idx" ON "content_affiliate_relations" USING btree ("status");
  CREATE INDEX IF NOT EXISTS "content_affiliate_relations_batch_idx" ON "content_affiliate_relations" USING btree ("batch_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "affiliate_processing_logs_batch_idx" ON "affiliate_processing_logs" USING btree ("batch_id");

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "affiliate_products_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "content_affiliate_relations_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "affiliate_processing_logs_id" integer;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "affiliate_processing_logs_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "content_affiliate_relations_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "affiliate_products_id";
  DROP TABLE IF EXISTS "affiliate_settings" CASCADE;
  DROP TABLE IF EXISTS "affiliate_processing_logs" CASCADE;
  DROP TABLE IF EXISTS "content_affiliate_relations" CASCADE;
  DROP TABLE IF EXISTS "affiliate_products_related_tools" CASCADE;
  DROP TABLE IF EXISTS "affiliate_products_markets" CASCADE;
  DROP TABLE IF EXISTS "affiliate_products_locales" CASCADE;
  DROP TABLE IF EXISTS "affiliate_products" CASCADE;
  DROP TYPE IF EXISTS "public"."enum_affiliate_products_related_tools";
  DROP TYPE IF EXISTS "public"."enum_affiliate_products_markets";
  DROP TYPE IF EXISTS "public"."enum_affiliate_products_category";
  DROP TYPE IF EXISTS "public"."enum_affiliate_products_link_source";
  DROP TYPE IF EXISTS "public"."enum_affiliate_products_validation_status";
  DROP TYPE IF EXISTS "public"."enum_affiliate_products_recommendation_type";
  `)
}
