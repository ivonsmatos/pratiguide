import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    CREATE TYPE "public"."enum_ads_position" AS ENUM(
      'home-top',
      'home-mid-1',
      'sidebar-top',
      'sidebar-bottom',
      'article-in-content',
      'home-mid-2',
      'home-bottom',
      'article-end'
    );
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;

  DO $$ BEGIN
    CREATE TYPE "public"."enum_ads_locale" AS ENUM('all', 'pt', 'en', 'es');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;

  DO $$ BEGIN
    CREATE TYPE "public"."enum_ads_creative_type" AS ENUM('image', 'html');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;

  CREATE TABLE IF NOT EXISTS "ads" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar NOT NULL,
    "position" "enum_ads_position" NOT NULL,
    "locale" "enum_ads_locale" DEFAULT 'all' NOT NULL,
    "priority" numeric DEFAULT 10,
    "active" boolean DEFAULT true,
    "starts_at" timestamp(3) with time zone NOT NULL,
    "ends_at" timestamp(3) with time zone,
    "creative_type" "enum_ads_creative_type" DEFAULT 'image' NOT NULL,
    "desktop_image_id" integer,
    "mobile_image_id" integer,
    "image_url" varchar,
    "link_url" varchar,
    "alt_text" varchar,
    "html_code" varchar,
    "open_in_new_tab" boolean DEFAULT true,
    "show_label" boolean DEFAULT true,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  DO $$ BEGIN
    ALTER TABLE "ads" ADD CONSTRAINT "ads_desktop_image_id_media_id_fk"
      FOREIGN KEY ("desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;

  DO $$ BEGIN
    ALTER TABLE "ads" ADD CONSTRAINT "ads_mobile_image_id_media_id_fk"
      FOREIGN KEY ("mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;

  CREATE INDEX IF NOT EXISTS "ads_position_idx" ON "ads" USING btree ("position");
  CREATE INDEX IF NOT EXISTS "ads_locale_idx" ON "ads" USING btree ("locale");
  CREATE INDEX IF NOT EXISTS "ads_active_idx" ON "ads" USING btree ("active");
  CREATE INDEX IF NOT EXISTS "ads_starts_at_idx" ON "ads" USING btree ("starts_at");
  CREATE INDEX IF NOT EXISTS "ads_ends_at_idx" ON "ads" USING btree ("ends_at");
  CREATE INDEX IF NOT EXISTS "ads_desktop_image_idx" ON "ads" USING btree ("desktop_image_id");
  CREATE INDEX IF NOT EXISTS "ads_mobile_image_idx" ON "ads" USING btree ("mobile_image_id");
  CREATE INDEX IF NOT EXISTS "ads_updated_at_idx" ON "ads" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "ads_created_at_idx" ON "ads" USING btree ("created_at");

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "ads_id" integer;

  DO $$ BEGIN
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ads_fk"
      FOREIGN KEY ("ads_id") REFERENCES "public"."ads"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;

  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_ads_id_idx"
    ON "payload_locked_documents_rels" USING btree ("ads_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "ads_id";
  DROP TABLE IF EXISTS "ads" CASCADE;
  DROP TYPE IF EXISTS "public"."enum_ads_creative_type";
  DROP TYPE IF EXISTS "public"."enum_ads_locale";
  DROP TYPE IF EXISTS "public"."enum_ads_position";
  `)
}
