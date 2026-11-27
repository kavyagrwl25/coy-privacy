import express from "express";
import { existsSync } from "node:fs";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_USER_ID, publicProfile } from "./database.js";

export function createApp(db, { serveClient = false } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(["/feed", "/swipe", "/matches"], (_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });
  app.use(express.json({ limit: "4kb" }));

  app.get("/feed", (_request, response) => {
    const rows = db
      .prepare(
        `
      SELECT p.id, p.name, p.age, p.bio, p.location, p.interests, p.photo
      FROM profiles p
      WHERE p.id != ?
        AND NOT EXISTS (
          SELECT 1 FROM swipes s
          WHERE s.sender_id = ? AND s.recipient_id = p.id
        )
      ORDER BY p.id ASC
    `,
      )
      .all(DEMO_USER_ID, DEMO_USER_ID);
    response.json({ profiles: rows.map(publicProfile) });
  });

  app.post("/swipe", (request, response, next) => {
    const body = request.body;
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).length !== 2 ||
      !Object.hasOwn(body, "targetId") ||
      !Object.hasOwn(body, "decision") ||
      !Number.isSafeInteger(body.targetId) ||
      body.targetId < 1 ||
      body.targetId === DEMO_USER_ID ||
      !["like", "pass"].includes(body.decision)
    ) {
      return response.status(400).json({
        error: "Send a valid targetId and a decision of like or pass.",
      });
    }

    const { targetId, decision } = body;
    const target = db
      .prepare("SELECT * FROM profiles WHERE id = ?")
      .get(targetId);
    if (!target)
      return response
        .status(404)
        .json({ error: "That profile does not exist." });

    // A single transaction makes saving and checking the reciprocal like atomic.
    // The ordered-pair primary key is also the idempotency key for retries.
    db.exec("BEGIN IMMEDIATE");
    try {
      const existing = db
        .prepare(
          `
        SELECT decision FROM swipes WHERE sender_id = ? AND recipient_id = ?
      `,
        )
        .get(DEMO_USER_ID, targetId);

      if (existing && existing.decision !== decision) {
        db.exec("ROLLBACK");
        return response.status(409).json({
          error: "A different decision was already saved for this profile.",
        });
      }
      if (!existing) {
        db.prepare(
          `INSERT INTO swipes (sender_id, recipient_id, decision) VALUES (?, ?, ?)`,
        ).run(DEMO_USER_ID, targetId, decision);
      }

      // A pass always has the same public result, including on a replay.
      const matched =
        decision === "like" &&
        Boolean(
          db
            .prepare(
              `
        SELECT 1 FROM swipes
        WHERE sender_id = ? AND recipient_id = ? AND decision = 'like'
      `,
            )
            .get(targetId, DEMO_USER_ID),
        );

      db.exec("COMMIT");
      return response.json({
        matched,
        profile: matched ? publicProfile(target) : null,
      });
    } catch (error) {
      db.exec("ROLLBACK");
      return next(error);
    }
  });

  app.get("/matches", (_request, response) => {
    const rows = db
      .prepare(
        `
      SELECT p.id, p.name, p.age, p.bio, p.location, p.interests, p.photo
      FROM profiles p
      JOIN swipes outgoing ON outgoing.recipient_id = p.id
        AND outgoing.sender_id = ? AND outgoing.decision = 'like'
      JOIN swipes incoming ON incoming.sender_id = p.id
        AND incoming.recipient_id = ? AND incoming.decision = 'like'
      ORDER BY outgoing.created_at DESC, p.id ASC
    `,
      )
      .all(DEMO_USER_ID, DEMO_USER_ID);
    response.json({ matches: rows.map(publicProfile) });
  });

  app.all(["/feed", "/swipe", "/matches"], (_request, response) => {
    response.set("Allow", _request.path === "/swipe" ? "POST" : "GET");
    response.status(405).json({ error: "This method is not supported." });
  });

  if (serveClient) {
    const clientDirectory = fileURLToPath(
      new URL("../client/dist/", import.meta.url),
    );
    const indexPath = fileURLToPath(
      new URL("../client/dist/index.html", import.meta.url),
    );
    app.use(express.static(clientDirectory));
    app.use((request, response, next) => {
      if (
        request.method === "GET" &&
        !extname(request.path) &&
        request.accepts("html") &&
        existsSync(indexPath)
      ) {
        return response.sendFile(indexPath);
      }
      return next();
    });
  }

  app.use((_request, response) =>
    response.status(404).json({ error: "Route not found." }),
  );
  app.use((error, _request, response, _next) => {
    if (error.type === "entity.parse.failed") {
      return response
        .status(400)
        .json({ error: "Send a valid JSON request body." });
    }
    if (error.type === "entity.too.large") {
      return response
        .status(413)
        .json({ error: "That request body is too large." });
    }
    console.error("Request failed:", error.message);
    return response
      .status(500)
      .json({ error: "Could not save your changes. Please try again." });
  });

  return app;
}
