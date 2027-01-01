import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Additive, idempotent migration: adds `product_key` to affiliate_products so
 * multiple offers (Amazon / AliExpress / Mercado Livre) for the SAME physical
 * product can be grouped by an explicit manual key (GTIN/EAN or pg:<slug>).
 * Hand-written (NOT auto-generated) because the Payload journal drifts from the
 * live DB; touches only the new column and its index. Nullable, no default —
 * existing rows stay NULL (ungrouped), preserving current behavior.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "affiliate_products"
      ADD COLUMN IF NOT EXISTS "product_key" varchar;

    CREATE INDEX IF NOT EXISTS "affiliate_products_product_key_idx"
      ON "affiliate_products" USING btree ("product_key");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "affiliate_products_product_key_idx";
    ALTER TABLE "affiliate_products" DROP COLUMN IF EXISTS "product_key";
  `)
}
