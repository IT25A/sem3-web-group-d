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


db.exec(`
    CREATE TABLE IF NOT EXISTS workouts (
          id        INTEGER PRIMARY KEY AUTOINCREMENT,
          userId    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name      TEXT    NOT NULL,
          createdAt TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
      )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS workout_exercises (
                                                     id         INTEGER PRIMARY KEY AUTOINCREMENT,
                                                     workoutId  INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
        exerciseId TEXT    NOT NULL,
        sets       INTEGER NOT NULL DEFAULT 3,
        reps       INTEGER NOT NULL DEFAULT 10,
        weight     REAL
    )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS workout_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        workoutId INTEGER REFERENCES workouts(id) ON DELETE SET NULL,
        workoutName TEXT NOT NULL,
        exercises TEXT NOT NULL,
        completedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    )
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS week_schedule (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        userId    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        day       TEXT    NOT NULL,
        workoutId INTEGER NOT NULL,
        title     TEXT    NOT NULL
    )
`);

try { db.exec(`ALTER TABLE goals ADD COLUMN completedAt TEXT`); } catch {}
try { db.exec(`ALTER TABLE users ADD COLUMN avatarUrl TEXT`); } catch {}
export default db;