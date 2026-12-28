import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    CREATE TYPE "public"."enum_articles_origin_locale" AS ENUM('pt', 'en', 'es');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;

  DO $$ BEGIN
    CREATE TYPE "public"."enum__articles_v_version_origin_locale" AS ENUM('pt', 'en', 'es');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;

  ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "is_series" boolean DEFAULT false;
  ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "menu_threshold" numeric DEFAULT 10;

  ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "origin_locale" "enum_articles_origin_locale" DEFAULT 'pt';
  ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "local_only" boolean DEFAULT false;
  ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "manual_publish_only" boolean DEFAULT false;
  ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "planned_tool_cta" varchar;
  ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "editorial_links" jsonb;

  ALTER TABLE "_articles_v" ADD COLUMN IF NOT EXISTS "version_origin_locale" "enum__articles_v_version_origin_locale" DEFAULT 'pt';
  ALTER TABLE "_articles_v" ADD COLUMN IF NOT EXISTS "version_local_only" boolean DEFAULT false;
  ALTER TABLE "_articles_v" ADD COLUMN IF NOT EXISTS "version_manual_publish_only" boolean DEFAULT false;
  ALTER TABLE "_articles_v" ADD COLUMN IF NOT EXISTS "version_planned_tool_cta" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN IF NOT EXISTS "version_editorial_links" jsonb;

  CREATE INDEX IF NOT EXISTS "articles_origin_locale_idx" ON "articles" USING btree ("origin_locale");
  CREATE INDEX IF NOT EXISTS "articles_local_only_idx" ON "articles" USING btree ("local_only");
  CREATE INDEX IF NOT EXISTS "articles_manual_publish_only_idx" ON "articles" USING btree ("manual_publish_only");
  CREATE INDEX IF NOT EXISTS "_articles_v_version_origin_locale_idx" ON "_articles_v" USING btree ("version_origin_locale");
  CREATE INDEX IF NOT EXISTS "_articles_v_version_local_only_idx" ON "_articles_v" USING btree ("version_local_only");
  CREATE INDEX IF NOT EXISTS "_articles_v_version_manual_publish_only_idx" ON "_articles_v" USING btree ("version_manual_publish_only");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "categories" DROP COLUMN IF EXISTS "is_series";
  ALTER TABLE "categories" DROP COLUMN IF EXISTS "menu_threshold";
  ALTER TABLE "articles" DROP COLUMN IF EXISTS "origin_locale";
  ALTER TABLE "articles" DROP COLUMN IF EXISTS "local_only";
  ALTER TABLE "articles" DROP COLUMN IF EXISTS "manual_publish_only";
  ALTER TABLE "articles" DROP COLUMN IF EXISTS "planned_tool_cta";
  ALTER TABLE "articles" DROP COLUMN IF EXISTS "editorial_links";
  ALTER TABLE "_articles_v" DROP COLUMN IF EXISTS "version_origin_locale";
  ALTER TABLE "_articles_v" DROP COLUMN IF EXISTS "version_local_only";
  ALTER TABLE "_articles_v" DROP COLUMN IF EXISTS "version_manual_publish_only";
  ALTER TABLE "_articles_v" DROP COLUMN IF EXISTS "version_planned_tool_cta";
  ALTER TABLE "_articles_v" DROP COLUMN IF EXISTS "version_editorial_links";`)
}
