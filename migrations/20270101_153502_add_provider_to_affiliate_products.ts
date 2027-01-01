import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Additive, idempotent migration: adds the `provider` column to affiliate_products
 * so offers can belong to Amazon, AliExpress or Mercado Livre.
 *
 * Hand-written (NOT the auto-generated diff) because Payload's schema journal had
 * drifted from the live database (tables already created by prior migrations), and
 * the generated diff would have attempted to CREATE/DROP existing tables — unsafe.
 * This migration only touches the new column and its enum type.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_affiliate_products_provider') THEN
      CREATE TYPE "public"."enum_affiliate_products_provider" AS ENUM('amazon', 'aliexpress', 'mercadolivre');
    END IF;
  END $$;

  ALTER TABLE "affiliate_products"
    ADD COLUMN IF NOT EXISTS "provider" "enum_affiliate_products_provider" DEFAULT 'amazon' NOT NULL;

  CREATE INDEX IF NOT EXISTS "affiliate_products_provider_idx"
    ON "affiliate_products" USING btree ("provider");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP INDEX IF EXISTS "affiliate_products_provider_idx";
  ALTER TABLE "affiliate_products" DROP COLUMN IF EXISTS "provider";
  DROP TYPE IF EXISTS "public"."enum_affiliate_products_provider";
  `)
}
