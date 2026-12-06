import * as migration_20261206_175414_initial from './20261206_175414_initial.ts';
import * as migration_20261206_200000_add_published_at from './20261206_200000_add_published_at.ts';

export const migrations = [
  {
    up: migration_20261206_175414_initial.up,
    down: migration_20261206_175414_initial.down,
    name: '20261206_175414_initial'
  },
  {
    up: migration_20261206_200000_add_published_at.up,
    down: migration_20261206_200000_add_published_at.down,
    name: '20261206_200000_add_published_at'
  },
];
