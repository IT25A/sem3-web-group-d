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

export default db;