import assert from "node:assert/strict";
import { test } from "node:test";

// No database at all: the site should still open and play.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "only-used-by-the-tests";
delete process.env.MONGODB_URI;
delete process.env.DB_URI;
const { default: request } = await import("supertest");
const { default: app } = await import("../app.js");

test("without a database visitors can listen, and saving says why it cannot", async () => {
  assert.ok((await request(app).get("/api/songs").expect(200)).body.songs.length > 20);
  assert.equal((await request(app).get("/api/account").expect(200)).body.user, null);
  assert.equal((await request(app).get("/api/features").expect(200)).body.accounts, false);
  const { body } = await request(app).post("/api/account/guest").expect(503);
  assert.match(body.message, /still play songs/);
});

test("other websites can link to us, but cannot change anything", async () => {
  const from = (site, call) => call.set("Sec-Fetch-Site", site);
  await from("cross-site", request(app).post("/api/account/guest")).expect(403);
  await from("cross-site", request(app).delete("/api/account/session")).expect(403);
  await from("cross-site", request(app).get("/api/songs")).expect(200);
  await from("same-origin", request(app).delete("/api/account/session")).expect(200);
  await request(app).delete("/api/account/session").expect(200); // old browsers do not send it
});
