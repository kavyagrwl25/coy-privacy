import { afterEach, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/app.js";
import {
  DEMO_USER_ID,
  openDatabase,
  seedDatabase,
} from "../server/database.js";

const PUBLIC_PROFILE_FIELDS = [
  "age",
  "bio",
  "id",
  "interests",
  "location",
  "name",
  "photo",
];
const NO_MATCH = { matched: false, profile: null };

describe("Coy Discover API", () => {
  let db;
  let app;

  beforeEach(() => {
    db = openDatabase(":memory:");
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
  });

  it("serves at least 30 adult profiles and only the public profile fields", async () => {
    const response = await request(app).get("/feed").expect(200);

    expect(Object.keys(response.body)).toEqual(["profiles"]);
    expect(response.body.profiles.length).toBeGreaterThanOrEqual(30);
    for (const profile of response.body.profiles) {
      expect(Object.keys(profile).sort()).toEqual(PUBLIC_PROFILE_FIELDS);
      expect(profile.id).not.toBe(DEMO_USER_ID);
      expect(profile.age).toBeGreaterThanOrEqual(18);
      expect(profile.name).toEqual(expect.any(String));
      expect(profile.bio).toEqual(expect.any(String));
      expect(profile.location).toEqual(expect.any(String));
      expect(profile.photo).toMatch(/^\/portraits\//);
      expect(Array.isArray(profile.interests)).toBe(true);
      expect(profile.interests.length).toBeGreaterThan(0);
    }
  });

  it("does not change feed content or ordering based on incoming likes", async () => {
    const withIncomingLikes = await request(app).get("/feed").expect(200);

    db.prepare("DELETE FROM swipes WHERE recipient_id = ?").run(DEMO_USER_ID);
    const withoutIncomingLikes = await request(app).get("/feed").expect(200);

    expect(withoutIncomingLikes.body).toEqual(withIncomingLikes.body);
    expect(
      withIncomingLikes.body.profiles.map((profile) => profile.id),
    ).toEqual(Array.from({ length: 32 }, (_, index) => index + 2));
  });

  it("starts with no matches even though several people liked the demo user", async () => {
    const response = await request(app).get("/matches").expect(200);
    expect(response.body).toEqual({ matches: [] });
  });

  it("records a one-sided like without creating a match", async () => {
    const response = await request(app)
      .post("/swipe")
      .send({ targetId: 2, decision: "like" })
      .expect(200);

    expect(response.body).toEqual(NO_MATCH);
    expect((await request(app).get("/matches")).body).toEqual({ matches: [] });
    const feed = await request(app).get("/feed").expect(200);
    expect(feed.body.profiles.some((profile) => profile.id === 2)).toBe(false);
  });

  it("confirms a mutual like and returns the matched public profile", async () => {
    const response = await request(app)
      .post("/swipe")
      .send({ targetId: 3, decision: "like" })
      .expect(200);

    expect(Object.keys(response.body).sort()).toEqual(["matched", "profile"]);
    expect(response.body.matched).toBe(true);
    expect(response.body.profile.id).toBe(3);
    expect(Object.keys(response.body.profile).sort()).toEqual(
      PUBLIC_PROFILE_FIELDS,
    );

    const matches = await request(app).get("/matches").expect(200);
    expect(matches.body).toEqual({ matches: [response.body.profile] });
    expect(
      (await request(app).get("/feed")).body.profiles.some(
        (profile) => profile.id === 3,
      ),
    ).toBe(false);
  });

  it("gives the same pass response with and without an incoming like", async () => {
    const incomingLike = await request(app)
      .post("/swipe")
      .send({ targetId: 3, decision: "pass" })
      .expect(200);
    const noIncomingLike = await request(app)
      .post("/swipe")
      .send({ targetId: 2, decision: "pass" })
      .expect(200);

    expect(incomingLike.body).toEqual(NO_MATCH);
    expect(noIncomingLike.body).toEqual(incomingLike.body);
    expect((await request(app).get("/matches")).body).toEqual({ matches: [] });
  });

  it.each([
    { targetId: 2, decision: "like" },
    { targetId: 3, decision: "like" },
    { targetId: 6, decision: "pass" },
  ])(
    "safely replays a saved $decision for profile $targetId after a lost response",
    async (swipe) => {
      const first = await request(app).post("/swipe").send(swipe).expect(200);
      const retry = await request(app).post("/swipe").send(swipe).expect(200);

      expect(retry.body).toEqual(first.body);
      const storedCount = db
        .prepare(
          "SELECT COUNT(*) AS count FROM swipes WHERE sender_id = ? AND recipient_id = ?",
        )
        .get(DEMO_USER_ID, swipe.targetId);
      expect(storedCount.count).toBe(1);
    },
  );

  it("handles rapid identical submissions without duplicate swipes or matches", async () => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app).post("/swipe").send({ targetId: 3, decision: "like" }),
      ),
    );

    for (const response of responses) {
      expect(response.status).toBe(200);
      expect(response.body).toEqual(responses[0].body);
    }
    expect((await request(app).get("/matches")).body.matches).toHaveLength(1);
  });

  it("enforces one swipe per ordered pair in SQLite itself", () => {
    const insert = db.prepare(
      "INSERT INTO swipes (sender_id, recipient_id, decision) VALUES (?, ?, ?)",
    );
    insert.run(DEMO_USER_ID, 2, "pass");
    expect(() => insert.run(DEMO_USER_ID, 2, "like")).toThrow(
      /UNIQUE constraint failed/,
    );

    // The opposite direction is a different ordered pair and remains valid.
    expect(() => insert.run(2, DEMO_USER_ID, "like")).not.toThrow();
  });

  it("rejects a conflicting retry while preserving the original decision", async () => {
    await request(app)
      .post("/swipe")
      .send({ targetId: 3, decision: "pass" })
      .expect(200);
    const conflict = await request(app)
      .post("/swipe")
      .send({ targetId: 3, decision: "like" })
      .expect(409);

    expect(conflict.body).toEqual({ error: expect.any(String) });
    expect((await request(app).get("/matches")).body).toEqual({ matches: [] });
    const stored = db
      .prepare(
        "SELECT decision FROM swipes WHERE sender_id = ? AND recipient_id = ?",
      )
      .get(DEMO_USER_ID, 3);
    expect(stored.decision).toBe("pass");
  });

  it.each([
    {},
    { targetId: 2 },
    { decision: "like" },
    { targetId: null, decision: "like" },
    { targetId: "2", decision: "like" },
    { targetId: true, decision: "like" },
    { targetId: 2.5, decision: "like" },
    { targetId: -2, decision: "like" },
    { targetId: 0, decision: "like" },
    { targetId: 1, decision: "like" },
    { targetId: 2, decision: "LIKE" },
    { targetId: 2, decision: "maybe" },
    { targetId: 2, decision: null },
    { targetId: 2, decision: "like", senderId: 3 },
    [],
  ])("rejects invalid input without saving a swipe: %j", async (body) => {
    const response = await request(app).post("/swipe").send(body).expect(400);

    expect(response.body).toEqual({ error: expect.any(String) });
    const storedCount = db
      .prepare("SELECT COUNT(*) AS count FROM swipes WHERE sender_id = ?")
      .get(DEMO_USER_ID);
    expect(storedCount.count).toBe(0);
  });

  it("rejects a nonexistent profile", async () => {
    const response = await request(app)
      .post("/swipe")
      .send({ targetId: 99999, decision: "like" })
      .expect(404);
    expect(response.body).toEqual({ error: expect.any(String) });
  });

  it("returns a JSON error for malformed JSON", async () => {
    const response = await request(app)
      .post("/swipe")
      .set("Content-Type", "application/json")
      .send('{"targetId":2,')
      .expect(400);
    expect(response.body).toEqual({ error: expect.any(String) });
  });

  it("returns every mutual match, once, with public fields only", async () => {
    for (const targetId of [3, 6, 10]) {
      await request(app)
        .post("/swipe")
        .send({ targetId, decision: "like" })
        .expect(200);
    }
    await request(app)
      .post("/swipe")
      .send({ targetId: 2, decision: "like" })
      .expect(200);
    await request(app)
      .post("/swipe")
      .send({ targetId: 15, decision: "pass" })
      .expect(200);

    const response = await request(app).get("/matches").expect(200);
    expect(Object.keys(response.body)).toEqual(["matches"]);
    expect(
      response.body.matches.map((profile) => profile.id).sort((a, b) => a - b),
    ).toEqual([3, 6, 10]);
    for (const profile of response.body.matches) {
      expect(Object.keys(profile).sort()).toEqual(PUBLIC_PROFILE_FIELDS);
    }
  });

  it("returns an empty feed after every profile has received a decision", async () => {
    const initial = await request(app).get("/feed").expect(200);
    for (const profile of initial.body.profiles) {
      await request(app)
        .post("/swipe")
        .send({ targetId: profile.id, decision: "pass" })
        .expect(200);
    }

    expect((await request(app).get("/feed").expect(200)).body).toEqual({
      profiles: [],
    });
    expect((await request(app).get("/matches").expect(200)).body).toEqual({
      matches: [],
    });
  });

  it("seeds idempotently without resetting reviewer progress", async () => {
    await request(app)
      .post("/swipe")
      .send({ targetId: 3, decision: "like" })
      .expect(200);
    const before = (await request(app).get("/feed")).body;

    seedDatabase(db);
    seedDatabase(db);

    expect((await request(app).get("/feed")).body).toEqual(before);
    expect(
      (await request(app).get("/matches")).body.matches.map(
        (profile) => profile.id,
      ),
    ).toEqual([3]);
  });
});

it("preserves swipes, matches, and safe retries after closing and reopening SQLite", async () => {
  const directory = mkdtempSync(join(tmpdir(), "coy-persistence-test-"));
  const filename = join(directory, "coy.sqlite");
  let db;

  try {
    db = openDatabase(filename);
    let app = createApp(db);
    const matched = await request(app)
      .post("/swipe")
      .send({ targetId: 3, decision: "like" })
      .expect(200);
    await request(app)
      .post("/swipe")
      .send({ targetId: 2, decision: "pass" })
      .expect(200);
    const savedFeed = (await request(app).get("/feed").expect(200)).body;
    const savedMatches = (await request(app).get("/matches").expect(200)).body;

    db.close();
    db = undefined;
    db = openDatabase(filename);
    app = createApp(db);

    expect((await request(app).get("/feed").expect(200)).body).toEqual(
      savedFeed,
    );
    expect((await request(app).get("/matches").expect(200)).body).toEqual(
      savedMatches,
    );
    const retry = await request(app)
      .post("/swipe")
      .send({ targetId: 3, decision: "like" })
      .expect(200);
    expect(retry.body).toEqual(matched.body);
  } finally {
    db?.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
