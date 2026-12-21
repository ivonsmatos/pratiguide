import * as migration_20261206_175414_initial from './20261206_175414_initial';
import * as migration_20261206_200000_add_published_at from './20261206_200000_add_published_at';
import * as migration_20261221_123133_add_tools_calculator_fields from './20261221_123133_add_tools_calculator_fields';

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
    name: '20261221_123133_add_tools_calculator_fields'
  },
];
