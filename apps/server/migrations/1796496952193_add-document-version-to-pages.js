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
    ALTER TABLE pages
    ADD COLUMN document_version BIGINT NOT NULL DEFAULT 0,
    ADD CONSTRAINT ck_pages_document_version_nonnegative
      CHECK (document_version >= 0);
  `);
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
  pgm.sql(`
    ALTER TABLE pages
    DROP COLUMN document_version,
    DROP CONSTRAINT ck_pages_document_version_nonnegative;
  `);
};
