import Database, { Database as BetterSqliteDatabase } from "better-sqlite3";
import { config } from "@/config";

let db: BetterSqliteDatabase | null = null;

export const getDb = (): BetterSqliteDatabase => {
  if (db) return db;
  db = new Database(config.sqlitePath);
  db.pragma("journal_mode = WAL");
  initializeSchema(db);
  return db;
};

const initializeSchema = (database: BetterSqliteDatabase): void => {
  database.exec(`
    CREATE TABLE IF NOT EXISTS metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      metric_key TEXT NOT NULL,
      value REAL,
      labels TEXT
    );

    CREATE TABLE IF NOT EXISTS feature_sets (
      version_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS feature_definitions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version_id TEXT NOT NULL,
      feature_key TEXT NOT NULL,
      definition_json TEXT NOT NULL,
      FOREIGN KEY (version_id) REFERENCES feature_sets(version_id)
    );

    CREATE TABLE IF NOT EXISTS feature_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id TEXT NOT NULL,
      feature_key TEXT NOT NULL,
      feature_value TEXT,
      feature_set_version TEXT NOT NULL,
      computed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ab_assignments (
      patient_id TEXT NOT NULL,
      feature_set_version TEXT NOT NULL,
      bucket TEXT NOT NULL,
      PRIMARY KEY (patient_id)
    );
  `);
};
