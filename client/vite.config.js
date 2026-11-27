import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react()],
  server: {
    proxy: {
      "/feed": "http://127.0.0.1:3001",
      "/swipe": "http://127.0.0.1:3001",
      "/matches": "http://127.0.0.1:3001",
    },
  },
});
