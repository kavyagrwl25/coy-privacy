// Run both development servers in one process: no shell-specific commands.
import { createServer } from "vite";
import { createApp } from "./app.js";
import { defaultDatabasePath, openDatabase } from "./database.js";
import { fileURLToPath } from "node:url";

const vite = await createServer({
  configFile: fileURLToPath(new URL("../client/vite.config.js", import.meta.url)),
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
});
const db = openDatabase(process.env.COY_DB_PATH || defaultDatabasePath);
const api = createApp(db).listen(3001, "127.0.0.1", () => {
  console.log("Coy API: http://127.0.0.1:3001");
});

api.on("error", async (error) => {
  console.error(`Could not start Coy API: ${error.message}`);
  await vite.close();
  db.close();
  process.exit(1);
});

await vite.listen();
vite.printUrls();

async function shutdown() {
  await vite.close();
  api.close(() => {
    db.close();
    process.exit(0);
  });
  api.closeIdleConnections();
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
