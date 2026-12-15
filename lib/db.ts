import Database from "better-sqlite3";
import path from "path";

const db = new Database(path.join(process.cwd(), "replog.db"));

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        name         TEXT    NOT NULL,
        email        TEXT    NOT NULL UNIQUE,
        passwordHash TEXT    NOT NULL,
        age          INTEGER,
        weight       REAL,
        height       REAL,
        createdAt    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS goals (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        userId       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title        TEXT    NOT NULL,
        category     TEXT    NOT NULL,
        targetValue  REAL    NOT NULL,
        currentValue REAL    NOT NULL DEFAULT 0,
        unit         TEXT    NOT NULL,
        deadline     TEXT,
        status       TEXT    NOT NULL DEFAULT 'active',
        createdAt    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    )
`);

db.exec(`
CREATE TABLE IF NOT EXISTS favorite_exercises (
    userId     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exerciseId TEXT    NOT NULL,
    PRIMARY KEY (userId, exerciseId)
)
`);


export default db;