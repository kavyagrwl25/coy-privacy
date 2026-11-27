import { openDatabase, defaultDatabasePath } from "./database.js";

const filename = process.env.COY_DB_PATH || defaultDatabasePath;
const db = openDatabase(filename);
const { count } = db.prepare("SELECT COUNT(*) AS count FROM profiles").get();
db.close();
console.log(
  `Seed ready: ${count - 1} fictional adult profiles. Existing swipe progress was preserved.`,
);
