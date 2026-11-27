import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import http from "supertest";
import { createApp } from "../../server/app.js";
import { DEMO_USER_ID, openDatabase } from "../../server/database.js";
import { readPendingSwipe, request, saveSwipe } from "../src/api.js";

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
        status: response.status,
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

  it.each([
    { targetId: 2, first: "like", stale: "pass", matchIds: [] },
    { targetId: 3, first: "like", stale: "pass", matchIds: [3] },
    { targetId: 3, first: "pass", stale: "like", matchIds: [] },
  ])(
    "recovers when another tab already saved $first and this tab submits $stale for profile $targetId",
    async ({ targetId, first, stale, matchIds }) => {
      const app = createApp(db);
      // Both tabs read this profile before either has made a decision.
      const staleFeed = await http(app).get("/feed").expect(200);
      expect(
        staleFeed.body.profiles.some((profile) => profile.id === targetId),
      ).toBe(true);
      await http(app)
        .post("/swipe")
        .send({ targetId, decision: first })
        .expect(200);

      // The stale tab must treat the 409 as server truth, not a retryable save.
      await expect(saveSwipe(targetId, stale)).resolves.toEqual({
        alreadyDecided: true,
      });
      expect(readPendingSwipe()).toBeNull();
      const feed = await request("/feed");
      const matches = await request("/matches");
      expect(feed.profiles.some((profile) => profile.id === targetId)).toBe(
        false,
      );
      expect(matches.matches.map((profile) => profile.id)).toEqual(matchIds);

      const stored = db
        .prepare(
          "SELECT decision FROM swipes WHERE sender_id = ? AND recipient_id = ?",
        )
        .get(DEMO_USER_ID, targetId);
      expect(stored.decision).toBe(first);
      const nextProfile = feed.profiles[0];
      await expect(saveSwipe(nextProfile.id, "pass")).resolves.toEqual({
        matched: false,
        profile: null,
      });
    },
  );

  it("recovers a conflicting pending action left in storage before a refresh", async () => {
    await http(createApp(db))
      .post("/swipe")
      .send({ targetId: 3, decision: "like" })
      .expect(200);
    localStorage.setItem(
      "coy.pending-swipe",
      JSON.stringify({ targetId: 3, decision: "pass" }),
    );

    vi.resetModules();
    const refreshedClient = await import("../src/api.js");
    const pending = refreshedClient.readPendingSwipe();
    await expect(
      refreshedClient.saveSwipe(pending.targetId, pending.decision),
    ).resolves.toEqual({ alreadyDecided: true });
    expect(refreshedClient.readPendingSwipe()).toBeNull();
    const feed = await refreshedClient.request("/feed");
    const matches = await refreshedClient.request("/matches");
    expect(feed.profiles.some((profile) => profile.id === 3)).toBe(false);
    expect(matches.matches.map((profile) => profile.id)).toEqual([3]);
  });

  it.each([
    { saved: "like", decision: "pass", result: { alreadyDecided: true } },
    {
      saved: null,
      decision: "like",
      result: { matched: false, profile: null },
    },
  ])(
    "does not erase another tab's pending action while resolving $decision after $saved",
    async ({ saved, decision, result }) => {
      if (saved) {
        await http(createApp(db))
          .post("/swipe")
          .send({ targetId: 2, decision: saved })
          .expect(200);
      }
      const unrelated = { targetId: 4, decision: "like" };
      const realFetch = fetchMock.getMockImplementation();
      fetchMock.mockImplementationOnce(async (...args) => {
        const response = await realFetch(...args);
        // Another tab writes its own pending request while this response is in flight.
        localStorage.setItem("coy.pending-swipe", JSON.stringify(unrelated));
        return response;
      });

      await expect(saveSwipe(2, decision)).resolves.toEqual(result);
      expect(readPendingSwipe()).toEqual(unrelated);
    },
  );

  it("keeps the pending action when the network fails before reaching the server", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Network unavailable"));
    await expect(saveSwipe(2, "pass")).rejects.toThrow("Network unavailable");
    expect(readPendingSwipe()).toEqual({ targetId: 2, decision: "pass" });
    expect(
      db
        .prepare("SELECT COUNT(*) AS count FROM swipes WHERE sender_id = ?")
        .get(DEMO_USER_ID).count,
    ).toBe(0);
    await expect(saveSwipe(2, "pass")).resolves.toEqual({
      matched: false,
      profile: null,
    });
    expect(readPendingSwipe()).toBeNull();
  });

  it("preserves the HTTP status on API errors so conflicts can be distinguished from failures", async () => {
    await expect(request("/missing-route")).rejects.toMatchObject({
      status: 404,
    });
  });
});
