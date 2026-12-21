"""SQLite database initialization and connection helpers for the Python Flask backend."""
import sqlite3
from config import DATABASE_PATH


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DATABASE_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    conn = get_connection()
    with conn:
        conn.executescript(
            """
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

            CREATE TABLE IF NOT EXISTS Detection_History (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                image_path TEXT NOT NULL,
                source_type TEXT NOT NULL DEFAULT 'upload',
                detection_date TEXT NOT NULL DEFAULT (datetime('now')),
                total_objects INTEGER NOT NULL DEFAULT 0,
                inference_engine TEXT NOT NULL DEFAULT 'YOLOv8',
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
            """
        )
    conn.close()
