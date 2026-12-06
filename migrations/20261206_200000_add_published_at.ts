import { sql } from '@payloadcms/db-postgres'
import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "published_at" timestamp(3) with time zone;
    ALTER TABLE "_articles_v" ADD COLUMN IF NOT EXISTS "version_published_at" timestamp(3) with time zone;
    CREATE INDEX IF NOT EXISTS "articles_published_at_idx" ON "articles" USING btree ("published_at");
    CREATE INDEX IF NOT EXISTS "_articles_v_version_version_published_at_idx" ON "_articles_v" USING btree ("version_published_at");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "_articles_v_version_version_published_at_idx";
    DROP INDEX IF EXISTS "articles_published_at_idx";
    ALTER TABLE "_articles_v" DROP COLUMN IF EXISTS "version_published_at";
    ALTER TABLE "articles" DROP COLUMN IF EXISTS "published_at";
  `)
}
