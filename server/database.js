import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { profiles } from "./profiles.js";

// Identity is deliberately server-owned. No request may select another sender.
export const DEMO_USER_ID = 1;
export const defaultDatabasePath = fileURLToPath(
  new URL("../data/coy.sqlite", import.meta.url),
);

export function seedDatabase(db) {
  const insertProfile = db.prepare(`
    INSERT OR IGNORE INTO profiles (id, name, age, bio, location, interests, photo)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertIncomingLike = db.prepare(`
    INSERT OR IGNORE INTO swipes (sender_id, recipient_id, decision)
    VALUES (?, ?, 'like')
  `);

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const profile of profiles) {
      insertProfile.run(
        profile.id,
        profile.name,
        profile.age,
        profile.bio,
        profile.location,
        JSON.stringify(profile.interests),
        profile.photo,
      );
    }
    // These fixtures are server-only. Feed order never depends on these likes.
    for (const senderId of [3, 6, 10, 15, 21, 28]) {
      insertIncomingLike.run(senderId, DEMO_USER_ID);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function openDatabase(filename = defaultDatabasePath) {
  if (filename !== ":memory:")
    mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);

  try {
    db.exec(`
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 5000;
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS profiles (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        age INTEGER NOT NULL CHECK (age >= 18),
        bio TEXT NOT NULL,
        location TEXT NOT NULL,
        interests TEXT NOT NULL,
        photo TEXT NOT NULL
      ) STRICT;

      CREATE TABLE IF NOT EXISTS swipes (
        sender_id INTEGER NOT NULL REFERENCES profiles(id),
        recipient_id INTEGER NOT NULL REFERENCES profiles(id),
        decision TEXT NOT NULL CHECK (decision IN ('like', 'pass')),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        PRIMARY KEY (sender_id, recipient_id),
        CHECK (sender_id != recipient_id)
      ) STRICT;
    `);
    seedDatabase(db);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

// Explicit fields prevent future private database columns leaking into APIs.
export function publicProfile(row) {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    bio: row.bio,
    location: row.location,
    interests: JSON.parse(row.interests),
    photo: row.photo,
  };
}
