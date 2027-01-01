import * as migration_20261206_175414_initial from './20261206_175414_initial';
import * as migration_20261206_200000_add_published_at from './20261206_200000_add_published_at';
import * as migration_20261221_123133_add_tools_calculator_fields from './20261221_123133_add_tools_calculator_fields';
import * as migration_20261228_171500_add_series_and_local_fields from './20261228_171500_add_series_and_local_fields';
import * as migration_20261228_180000_add_ads_collection from './20261228_180000_add_ads_collection';
import * as migration_20270101_100000_add_affiliate_products from './20270101_100000_add_affiliate_products';
import * as migration_20270101_140000_add_multiaffiliate_and_finance_tables from './20270101_140000_add_multiaffiliate_and_finance_tables';
import * as migration_20270101_153502_add_provider_to_affiliate_products from './20270101_153502_add_provider_to_affiliate_products';
import * as migration_20270101_170000_add_product_key_to_affiliate_products from './20270101_170000_add_product_key_to_affiliate_products';
import * as migration_20270101_180000_add_finance_status_fields from './20270101_180000_add_finance_status_fields';
import * as migration_20270101_190000_add_transaction_id_to_finance from './20270101_190000_add_transaction_id_to_finance';

export const migrations = [
  {
    up: migration_20261206_175414_initial.up,
    down: migration_20261206_175414_initial.down,
    name: '20261206_175414_initial',
  },
  {
    up: migration_20261206_200000_add_published_at.up,
    down: migration_20261206_200000_add_published_at.down,
    name: '20261206_200000_add_published_at',
  },
  {
    up: migration_20261221_123133_add_tools_calculator_fields.up,
    down: migration_20261221_123133_add_tools_calculator_fields.down,
    name: '20261221_123133_add_tools_calculator_fields',
  },
  {
    up: migration_20261228_171500_add_series_and_local_fields.up,
    down: migration_20261228_171500_add_series_and_local_fields.down,
    name: '20261228_171500_add_series_and_local_fields',
  },
  {
    up: migration_20261228_180000_add_ads_collection.up,
    down: migration_20261228_180000_add_ads_collection.down,
    name: '20261228_180000_add_ads_collection',
  },
  {
    up: migration_20270101_100000_add_affiliate_products.up,
    down: migration_20270101_100000_add_affiliate_products.down,
    name: '20270101_100000_add_affiliate_products',
  },
  {
    up: migration_20270101_140000_add_multiaffiliate_and_finance_tables.up,
    down: migration_20270101_140000_add_multiaffiliate_and_finance_tables.down,
    name: '20270101_140000_add_multiaffiliate_and_finance_tables',
  },
  {
    up: migration_20270101_153502_add_provider_to_affiliate_products.up,
    down: migration_20270101_153502_add_provider_to_affiliate_products.down,
    name: '20270101_153502_add_provider_to_affiliate_products'
  },
  {
    up: migration_20270101_170000_add_product_key_to_affiliate_products.up,
    down: migration_20270101_170000_add_product_key_to_affiliate_products.down,
    name: '20270101_170000_add_product_key_to_affiliate_products'
  },
  {
    up: migration_20270101_180000_add_finance_status_fields.up,
    down: migration_20270101_180000_add_finance_status_fields.down,
    name: '20270101_180000_add_finance_status_fields'
  },
  {
    up: migration_20270101_190000_add_transaction_id_to_finance.up,
    down: migration_20270101_190000_add_transaction_id_to_finance.down,
    name: '20270101_190000_add_transaction_id_to_finance'
  },
];
