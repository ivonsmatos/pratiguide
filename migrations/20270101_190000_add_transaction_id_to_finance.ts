import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Additive, idempotent: transaction_id on affiliate_performance_reports so different
 * transactions on the same day are not collapsed by dedup. Hand-written; nullable.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "affiliate_performance_reports" ADD COLUMN IF NOT EXISTS "transaction_id" varchar;
    CREATE INDEX IF NOT EXISTS "affiliate_performance_reports_transaction_id_idx"
      ON "affiliate_performance_reports" USING btree ("transaction_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "affiliate_performance_reports_transaction_id_idx";
    ALTER TABLE "affiliate_performance_reports" DROP COLUMN IF EXISTS "transaction_id";
  `)
}
