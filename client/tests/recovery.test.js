import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import http from "supertest";
import { createApp } from "../../server/app.js";
import { DEMO_USER_ID, openDatabase } from "../../server/database.js";
import { readPendingSwipe, saveSwipe } from "../src/api.js";

describe("pending swipe recovery", () => {
  let db;
  let fetchMock;
  let loseNextResponse;

  beforeEach(() => {
    db = openDatabase(":memory:");
    const app = createApp(db);
    const storage = new Map();
    loseNextResponse = false;

    vi.stubGlobal("localStorage", {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    });

    // Exercise the real Express route and SQLite transaction. Only the browser
    // fetch interface is adapted, so a simulated lost response happens after
    // the server has committed the decision.
    fetchMock = vi.fn(async (path, options = {}) => {
      const method = (options.method || "GET").toLowerCase();
      let operation = http(app)
        [method](path)
        .set(options.headers || {});
      if (options.body !== undefined) operation = operation.send(options.body);
      const response = await operation;

      if (loseNextResponse) {
        loseNextResponse = false;
        throw new TypeError("Simulated connection loss after the save");
      }

      return {
        ok: response.status >= 200 && response.status < 300,
        json: async () => response.body,
      };
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    db.close();
  });

  it("replays the same decision after a committed save loses its response", async () => {
    loseNextResponse = true;
    await expect(saveSwipe(3, "like")).rejects.toThrow(
      "Simulated connection loss",
    );

    expect(readPendingSwipe()).toEqual({ targetId: 3, decision: "like" });
    const committed = db
      .prepare(
        "SELECT decision FROM swipes WHERE sender_id = ? AND recipient_id = ?",
      )
      .get(DEMO_USER_ID, 3);
    expect(committed.decision).toBe("like");

    const recovered = await saveSwipe(3, "like");
    expect(recovered.matched).toBe(true);
    expect(recovered.profile.id).toBe(3);
    expect(readPendingSwipe()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const count = db
      .prepare(
        "SELECT COUNT(*) AS count FROM swipes WHERE sender_id = ? AND recipient_id = ?",
      )
      .get(DEMO_USER_ID, 3);
    expect(count.count).toBe(1);
  });

  it.each([
    { targetId: 3, decision: "pass" },
    { targetId: 2, decision: "like" },
  ])(
    "preserves an unresolved like when another decision is attempted: %j",
    async (next) => {
      loseNextResponse = true;
      await expect(saveSwipe(3, "like")).rejects.toThrow(
        "Simulated connection loss",
      );

      await expect(saveSwipe(next.targetId, next.decision)).rejects.toThrow(
        "Retry the pending decision before making another choice.",
      );

      expect(readPendingSwipe()).toEqual({ targetId: 3, decision: "like" });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const count = db
        .prepare("SELECT COUNT(*) AS count FROM swipes WHERE sender_id = ?")
        .get(DEMO_USER_ID);
      expect(count.count).toBe(1);
    },
  );

  it("recovers the original pending value after reloading the client module", async () => {
    loseNextResponse = true;
    await expect(saveSwipe(3, "like")).rejects.toThrow(
      "Simulated connection loss",
    );

    // A new module instance models a page refresh while storage and SQLite
    // retain the pending request and the already committed decision.
    vi.resetModules();
    const refreshedClient = await import("../src/api.js");
    const pending = refreshedClient.readPendingSwipe();
    expect(pending).toEqual({ targetId: 3, decision: "like" });

    const result = await refreshedClient.saveSwipe(
      pending.targetId,
      pending.decision,
    );
    expect(result.matched).toBe(true);
    expect(refreshedClient.readPendingSwipe()).toBeNull();

    const matches = await http(createApp(db)).get("/matches").expect(200);
    expect(matches.body.matches.map((profile) => profile.id)).toEqual([3]);
  });
});
