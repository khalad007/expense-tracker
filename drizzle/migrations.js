// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import m0000 from './20261130182805_initial/migration.sql';
import m0001 from './20261217084518_breezy_ikaris/migration.sql';
import m0002 from './20261217092100_messy_killmonger/migration.sql';

export default {
  migrations: {
    '20261130182805_initial': m0000,
    '20261217084518_breezy_ikaris': m0001,
    '20261217092100_messy_killmonger': m0002,
  },
};
