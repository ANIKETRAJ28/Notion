/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
  pgm.sql(`
    ALTER TABLE blocks
    ALTER COLUMN position TYPE NUMERIC
    USING position::NUMERIC;

    ALTER TABLE blocks
    ALTER COLUMN position SET DEFAULT 1000;
  `);
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
  pgm.sql(`
    ALTER TABLE blocks
    ALTER COLUMN position TYPE INTEGER
    USING ROUND(position)::INTEGER;

    ALTER TABLE blocks
    ALTER COLUMN position SET DEFAULT 0;
  `);
};
