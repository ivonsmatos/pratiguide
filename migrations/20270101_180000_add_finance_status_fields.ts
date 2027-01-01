import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Additive, idempotent migration: commission status breakdown + payment fields on
 * affiliate_performance_reports (estimated/approved/cancelled/paid, payment date/status).
 * Hand-written (NOT auto-generated) due to Payload journal drift vs. live DB.
 * All columns nullable — absence means "indisponível", never 0.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_affiliate_performance_reports_payment_status') THEN
      CREATE TYPE "public"."enum_affiliate_performance_reports_payment_status" AS ENUM('estimated', 'approved', 'cancelled', 'paid');
    END IF;
  END $$;

  ALTER TABLE "affiliate_performance_reports" ADD COLUMN IF NOT EXISTS "commissions_estimated" numeric;
  ALTER TABLE "affiliate_performance_reports" ADD COLUMN IF NOT EXISTS "commissions_approved" numeric;
  ALTER TABLE "affiliate_performance_reports" ADD COLUMN IF NOT EXISTS "commissions_cancelled" numeric;
  ALTER TABLE "affiliate_performance_reports" ADD COLUMN IF NOT EXISTS "commissions_paid" numeric;
  ALTER TABLE "affiliate_performance_reports" ADD COLUMN IF NOT EXISTS "payment_date" timestamp(3) with time zone;
  ALTER TABLE "affiliate_performance_reports" ADD COLUMN IF NOT EXISTS "payment_status" "enum_affiliate_performance_reports_payment_status";
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "affiliate_performance_reports" DROP COLUMN IF EXISTS "payment_status";
  ALTER TABLE "affiliate_performance_reports" DROP COLUMN IF EXISTS "payment_date";
  ALTER TABLE "affiliate_performance_reports" DROP COLUMN IF EXISTS "commissions_paid";
  ALTER TABLE "affiliate_performance_reports" DROP COLUMN IF EXISTS "commissions_cancelled";
  ALTER TABLE "affiliate_performance_reports" DROP COLUMN IF EXISTS "commissions_approved";
  ALTER TABLE "affiliate_performance_reports" DROP COLUMN IF EXISTS "commissions_estimated";
  DROP TYPE IF EXISTS "public"."enum_affiliate_performance_reports_payment_status";
  `)
}
