import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "tools_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar,
  	"answer" varchar
  );

  CREATE TABLE IF NOT EXISTS "_tools_v_version_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"question" varchar,
  	"answer" varchar,
  	"_uuid" varchar
  );

  ALTER TABLE "tools" ADD COLUMN IF NOT EXISTS "component" varchar;
  ALTER TABLE "tools_locales" ADD COLUMN IF NOT EXISTS "intro" jsonb;
  ALTER TABLE "_tools_v" ADD COLUMN IF NOT EXISTS "version_component" varchar;
  ALTER TABLE "_tools_v_locales" ADD COLUMN IF NOT EXISTS "version_intro" jsonb;
  ALTER TABLE "tools_faq" DROP CONSTRAINT IF EXISTS "tools_faq_parent_id_fk";
  ALTER TABLE "tools_faq" ADD CONSTRAINT "tools_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."tools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v_version_faq" DROP CONSTRAINT IF EXISTS "_tools_v_version_faq_parent_id_fk";
  ALTER TABLE "_tools_v_version_faq" ADD CONSTRAINT "_tools_v_version_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_tools_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX IF NOT EXISTS "tools_faq_order_idx" ON "tools_faq" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "tools_faq_parent_id_idx" ON "tools_faq" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "tools_faq_locale_idx" ON "tools_faq" USING btree ("_locale");
  CREATE INDEX IF NOT EXISTS "_tools_v_version_faq_order_idx" ON "_tools_v_version_faq" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "_tools_v_version_faq_parent_id_idx" ON "_tools_v_version_faq" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "_tools_v_version_faq_locale_idx" ON "_tools_v_version_faq" USING btree ("_locale");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE IF EXISTS "tools_faq" CASCADE;
  DROP TABLE IF EXISTS "_tools_v_version_faq" CASCADE;
  ALTER TABLE "tools" DROP COLUMN IF EXISTS "component";
  ALTER TABLE "tools_locales" DROP COLUMN IF EXISTS "intro";
  ALTER TABLE "_tools_v" DROP COLUMN IF EXISTS "version_component";
  ALTER TABLE "_tools_v_locales" DROP COLUMN IF EXISTS "version_intro";`)
}
