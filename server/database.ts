import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SEED_WASTE_CATEGORIES } from './wasteData.ts';

const DB_DIR = path.resolve(process.cwd(), 'database');
export const DB_PATH = path.join(DB_DIR, 'smart_waste.db');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);

  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS Users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      theme_preference TEXT NOT NULL DEFAULT 'light',
      notifications_enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS Password_Reset_Tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Detection_History (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      image_path TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'upload',
      detection_date TEXT NOT NULL DEFAULT (datetime('now')),
      total_objects INTEGER NOT NULL DEFAULT 0,
      inference_engine TEXT NOT NULL DEFAULT 'Vision Object Detector',
      summary_note TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Detected_Objects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      detection_id INTEGER NOT NULL,
      object_name TEXT NOT NULL,
      category TEXT NOT NULL,
      classification_group TEXT NOT NULL DEFAULT 'Non-recyclable',
      confidence REAL NOT NULL,
      bbox_x REAL NOT NULL DEFAULT 0,
      bbox_y REAL NOT NULL DEFAULT 0,
      bbox_w REAL NOT NULL DEFAULT 0,
      bbox_h REAL NOT NULL DEFAULT 0,
      decomposition_estimate TEXT NOT NULL,
      recycling_method TEXT NOT NULL,
      FOREIGN KEY (detection_id) REFERENCES Detection_History(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Waste_Categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_name TEXT NOT NULL UNIQUE,
      classification_group TEXT NOT NULL,
      description TEXT NOT NULL,
      common_examples TEXT NOT NULL,
      decomposition_range TEXT NOT NULL,
      decomposition_factors TEXT NOT NULL,
      environmental_impact TEXT NOT NULL,
      recycling_possibility TEXT NOT NULL,
      preparation_method TEXT NOT NULL,
      recycling_instructions TEXT NOT NULL,
      reuse_suggestions TEXT NOT NULL,
      environmental_benefit TEXT NOT NULL,
      disposal_method TEXT NOT NULL,
      reference_source TEXT NOT NULL,
      color_hex TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_detection_history_user_date
      ON Detection_History(user_id, detection_date DESC);

    CREATE INDEX IF NOT EXISTS idx_detected_objects_detection_id
      ON Detected_Objects(detection_id);

    CREATE INDEX IF NOT EXISTS idx_detected_objects_category
      ON Detected_Objects(category);
  `);

  const upsertCategory = db.prepare(`
    INSERT INTO Waste_Categories (
      category_name,
      classification_group,
      description,
      common_examples,
      decomposition_range,
      decomposition_factors,
      environmental_impact,
      recycling_possibility,
      preparation_method,
      recycling_instructions,
      reuse_suggestions,
      environmental_benefit,
      disposal_method,
      reference_source,
      color_hex
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(category_name) DO UPDATE SET
      classification_group = excluded.classification_group,
      description = excluded.description,
      common_examples = excluded.common_examples,
      decomposition_range = excluded.decomposition_range,
      decomposition_factors = excluded.decomposition_factors,
      environmental_impact = excluded.environmental_impact,
      recycling_possibility = excluded.recycling_possibility,
      preparation_method = excluded.preparation_method,
      recycling_instructions = excluded.recycling_instructions,
      reuse_suggestions = excluded.reuse_suggestions,
      environmental_benefit = excluded.environmental_benefit,
      disposal_method = excluded.disposal_method,
      reference_source = excluded.reference_source,
      color_hex = excluded.color_hex
  `);

  for (const cat of SEED_WASTE_CATEGORIES) {
    upsertCategory.run(
      cat.category_name,
      cat.classification_group,
      cat.description,
      JSON.stringify(cat.common_examples),
      cat.decomposition_range,
      cat.decomposition_factors,
      cat.environmental_impact,
      cat.recycling_possibility,
      cat.preparation_method,
      JSON.stringify(cat.recycling_instructions),
      JSON.stringify(cat.reuse_suggestions),
      cat.environmental_benefit,
      cat.disposal_method,
      cat.reference_source,
      cat.color_hex
    );
  }

  dbInstance = db;
  return db;
}
