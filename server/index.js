import { createApp } from "./app.js";
import { openDatabase, defaultDatabasePath } from "./database.js";

const databasePath = process.env.COY_DB_PATH || defaultDatabasePath;
const db = openDatabase(databasePath);
const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || "127.0.0.1";
// Vite handles pages during development; npm start serves the built app too.
const app = createApp(db, { serveClient: true });
const server = app.listen(port, host, () => {
  console.log(`Coy server is ready at http://${host}:${port}`);
});

server.on("error", (error) => {
  console.error(`Could not start Coy: ${error.message}`);
  db.close();
  process.exitCode = 1;
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
  // Keep shutdown bounded if a browser leaves a connection open.
  server.closeIdleConnections();
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
