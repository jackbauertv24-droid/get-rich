import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { config } from '../../config';
import { createLogger } from '../../utils/logger';

const logger = createLogger('Database');

let db: Database.Database;
let initialized = false;

export function getDb(): Database.Database {
  if (!db) {
    return initDb();
  }
  return db;
}

export function initDb(dbPath?: string): Database.Database {
  if (initialized && db) return db;

  const path = dbPath || config.db.path;
  if (!initialized) {
    logger.info(`Initializing database at ${path}`);
  }

  db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  if (!initialized) {
    const schemaPath = join(__dirname, 'migrations', 'schema.sql');
    const schema = readFileSync(schemaPath, 'utf-8');
    db.exec(schema);
    initialized = true;
    logger.info('Database initialized and schema applied');
  }

  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    logger.info('Database connection closed');
  }
}
