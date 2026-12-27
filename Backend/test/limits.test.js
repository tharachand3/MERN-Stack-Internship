import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

// These two protections look at NODE_ENV themselves, so each test sets it. No database here.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "only-used-by-the-tests";
const { default: express } = await import("express");
const { default: request } = await import("supertest");
const { limitTo } = await import("../middleware/limits.js");
const { signIn } = await import("../middleware/session.js");

beforeEach(() => {
  process.env.NODE_ENV = "production";
});
afterEach(() => {
  process.env.NODE_ENV = "test";
});

const appWith = (limit) => {
  const app = express();
  app.post("/", limit, (req, res) => res.status(req.query.wrong ? 401 : 200).json({}));
  return app;
};

test("after too many tries the answer is a short message", async () => {
  const app = appWith(limitTo(3, 15));
  for (let count = 0; count < 3; count += 1) await request(app).post("/").expect(200);
  const { body } = await request(app).post("/").expect(429);
  assert.match(body.message, /Too many tries/);
});

test("at sign-in only the wrong passwords count", async () => {
  const app = appWith(limitTo(3, 15, { skipSuccessfulRequests: true }));
  for (let count = 0; count < 10; count += 1) await request(app).post("/").expect(200);
  for (let count = 0; count < 3; count += 1) await request(app).post("/?wrong=1").expect(401);
  await request(app).post("/?wrong=1").expect(429);
});

test("the sign-in cookie is out of reach for scripts, other websites and plain http", async () => {
  const app = express();
  app.get("/", (req, res) => {
    signIn(res, { id: "someone" });
    res.end();
  });
  const cookie = (await request(app).get("/")).headers["set-cookie"][0];
  for (const rule of [/HttpOnly/, /Secure/, /SameSite=Lax/]) assert.match(cookie, rule);
});
