import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { anyone, browser, PASSWORD, signedUp, start, stop, wait } from "./helpers.js";
import { Part } from "../models/part.js";
import { User } from "../models/user.js";
import { outbox } from "../services/mail.js";

before(start);
after(stop);

const logIn = (person, email, password = PASSWORD) =>
  person.post("/api/account/session").send({ email, password });

test("signing up signs you in, and never sends the password or token back", async () => {
  const person = browser();
  const { body, headers } = await person
    .post("/api/account")
    .send({ name: "Asha", email: "Asha@Example.com", password: PASSWORD })
    .expect(201);
  assert.deepEqual(Object.keys(body.user).sort(), ["email", "id", "isGuest", "name"]);
  assert.equal(body.user.email, "asha@example.com");
  assert.match(headers["set-cookie"][0], /HttpOnly/);
  assert.ok(!JSON.stringify(body).includes("token"));

  const me = await person.get("/api/account").expect(200);
  assert.equal(me.body.user.name, "Asha");
  await person.delete("/api/account/session").expect(200);
  assert.equal((await person.get("/api/account").expect(200)).body.user, null);
});

test("sign-up says what is wrong", async () => {
  const { email } = await signedUp("Taken");
  const cases = [
    [{ name: "B", email, password: PASSWORD }, 409, /already has an account/],
    [{ name: "B", email: "not-an-email", password: PASSWORD }, 400, /valid email/],
    [{ name: "B", email: "b@example.com", password: "short" }, 400, /at least 8/],
    [{ name: " ", email: "b@example.com", password: PASSWORD }, 400, /your name/],
    [{ name: "B", email: "b@example.com", password: PASSWORD, photo: "javascript:alert(1)" }, 400, /photo/],
  ];
  for (const [body, status, message] of cases) {
    const response = await anyone().post("/api/account").send(body).expect(status);
    assert.match(response.body.message, message);
  }
});

test("a database command cannot stand in for an email or password", async () => {
  await signedUp("Target");
  for (const body of [
    { email: { $gt: "" }, password: PASSWORD },
    { email: "target@example.com", password: { $gt: "" } },
  ]) await anyone().post("/api/account/session").send(body).expect(400);
  await anyone().post("/api/account/reset").send({ token: { $gt: "" }, password: PASSWORD }).expect(400);
});

test("a wrong email and a wrong password get the same answer", async () => {
  const { email } = await signedUp("Real");
  const first = await logIn(anyone(), email, "wrong-password").expect(401);
  const second = await logIn(anyone(), "nobody@example.com").expect(401);
  assert.equal(first.body.message, second.body.message);
});

test("a guest who signs up keeps everything, for good", async () => {
  const person = browser();
  const { body } = await person.post("/api/account/guest").expect(201);
  assert.equal(body.user.isGuest, true);
  const days = ((await User.findById(body.user.id)).expiresAt - Date.now()) / 86_400_000;
  assert.ok(days > 6.9 && days <= 7);
  assert.ok(Date.parse(body.user.expiresAt) > Date.now(), "the website can say until when");
  await person.put("/api/favourites/ninnukori").expect(200);
  await person.post("/api/parts").send({ songId: "ninnukori", name: "Pallavi", start: 0, end: 20 }).expect(201);
  assert.ok((await Part.findOne({ user: body.user.id })).expiresAt, "a guest's parts delete themselves too");

  await person.post("/api/account").send({ name: "Bala", email: "bala@example.com", password: PASSWORD }).expect(201);
  const saved = await User.findById(body.user.id);
  assert.equal(saved.isGuest, false);
  assert.equal(saved.expiresAt, undefined);
  assert.equal((await person.get("/api/favourites").expect(200)).body.songs.length, 1);
  assert.equal((await Part.findOne({ user: body.user.id })).expiresAt, undefined);
});

test("a guest who signs in to an old account takes the saved things along", async () => {
  const { person, email } = await signedUp("Chitra");
  await person.put("/api/favourites/desh").expect(200);

  const guest = browser();
  const { body } = await guest.post("/api/account/guest").expect(201);
  await guest.put("/api/favourites/desh").expect(200);
  await guest.put("/api/favourites/hitman").expect(200);
  await guest.post("/api/parts").send({ songId: "desh", name: "Start", start: 0, end: 9 }).expect(201);
  await logIn(guest, email).expect(200);

  const { songs } = (await guest.get("/api/favourites").expect(200)).body;
  assert.deepEqual(songs.map((song) => song.id).sort(), ["desh", "hitman"]);
  assert.equal((await guest.get("/api/parts").expect(200)).body.parts.length, 1);
  assert.equal(await User.findById(body.user.id), null, "the guest account is gone");
});

test("a new email or password needs the current password, and signs out other browsers", async () => {
  const { person, email } = await signedUp("Devi");
  const change = (body) => person.patch("/api/account").send(body);
  await change({ name: "Devi R" }).expect(200);
  await change({ email: "new@example.com" }).expect(403);
  await change({ newPassword: "another-secret", currentPassword: "wrong" }).expect(403);

  const laptop = browser();
  await logIn(laptop, email).expect(200);
  await wait(2100); // sign-in times are kept in whole seconds
  await change({ newPassword: "another-secret", currentPassword: PASSWORD }).expect(200);
  assert.equal((await laptop.get("/api/account").expect(200)).body.user, null);
  assert.equal((await person.get("/api/account").expect(200)).body.user.name, "Devi R");
  await logIn(anyone(), email).expect(401);
  await logIn(anyone(), email, "another-secret").expect(200);
});

test("after changing only the email, the same password still signs you in", async () => {
  const { person, email } = await signedUp("Farida");
  const { password: before } = await User.findOne({ email }).select("+password");
  await person.patch("/api/account").send({ email: "farida.new@example.com", currentPassword: PASSWORD }).expect(200);

  const saved = await User.findOne({ email: "farida.new@example.com" }).select("+password");
  assert.equal(saved.password, before, "the saved password was not touched");
  await logIn(anyone(), "farida.new@example.com").expect(200);
  await logIn(anyone(), email).expect(401);
});

test("guests cannot change the account", async () => {
  const guest = browser();
  await guest.post("/api/account/guest").expect(201);
  await guest.patch("/api/account").send({ name: "Me" }).expect(403);
});

test("a reset link works once, and nobody learns which emails exist", async () => {
  const { email } = await signedUp("Esha");
  const real = await anyone().post("/api/account/forgot").send({ email }).expect(200);
  const fake = await anyone().post("/api/account/forgot").send({ email: "nobody@example.com" }).expect(200);
  assert.equal(real.body.message, fake.body.message);
  assert.equal(outbox.length, 1);
  assert.equal(outbox[0].to, email);

  const token = outbox[0].text.match(/reset-password\/(\w+)/)[1];
  assert.notEqual((await User.findOne({ email }).select("+resetToken")).resetToken, token, "only a hash is stored");
  const reset = (body) => anyone().post("/api/account/reset").send(body);
  await reset({ token, password: "short" }).expect(400);
  await reset({ token, password: "brand-new-secret" }).expect(200);
  await reset({ token, password: "second-try-secret" }).expect(400);
  await logIn(anyone(), email, "brand-new-secret").expect(200);
});

test("a reset link stops after 15 minutes", async () => {
  const { email } = await signedUp("Gita");
  await anyone().post("/api/account/forgot").send({ email }).expect(200);
  const { resetExpiresAt } = await User.findOne({ email }).select("+resetExpiresAt");
  assert.ok(Math.abs(resetExpiresAt - Date.now() - 15 * 60_000) < 5000);

  const token = outbox.at(-1).text.match(/reset-password\/(\w+)/)[1];
  await User.updateOne({ email }, { resetExpiresAt: new Date(Date.now() - 1000) });
  await anyone().post("/api/account/reset").send({ token, password: "too-late-secret" }).expect(400);
  await logIn(anyone(), email).expect(200);
});

test("a guest who comes back with a reset link takes the saved things along", async () => {
  const { email } = await signedUp("Hema");
  const guest = browser();
  const { body } = await guest.post("/api/account/guest").expect(201);
  await guest.put("/api/favourites/desh").expect(200);
  await guest.post("/api/parts").send({ songId: "desh", name: "Start", start: 0, end: 9 }).expect(201);

  await guest.post("/api/account/forgot").send({ email }).expect(200);
  const token = outbox.at(-1).text.match(/reset-password\/(\w+)/)[1];
  await guest.post("/api/account/reset").send({ token, password: "brand-new-secret" }).expect(200);

  assert.equal((await guest.get("/api/favourites").expect(200)).body.songs.length, 1);
  assert.equal((await guest.get("/api/parts").expect(200)).body.parts.length, 1);
  assert.equal((await Part.findOne({ name: "Start", "song.id": "desh" }).sort({ _id: -1 })).expiresAt, undefined);
  assert.equal(await User.findById(body.user.id), null, "the guest account is gone");
  await logIn(anyone(), email, "brand-new-secret").expect(200);
});

test("two full lists of favourites do not keep anybody from signing in", async () => {
  const { email } = await signedUp("Indu");
  const list = (word, count) =>
    Array.from({ length: count }, (_, index) => ({ id: `${word}-${index}`, name: "x", artist: "x", seconds: 60, audio: "x" }));
  await User.updateOne({ email }, { favourites: list("old", 499) });
  const guest = browser();
  const { body } = await guest.post("/api/account/guest").expect(201);
  await User.updateOne({ _id: body.user.id }, { favourites: list("new", 3) });
  await logIn(guest, email).expect(200);
  assert.equal((await guest.get("/api/favourites").expect(200)).body.songs.length, 500);
});

test("broken requests get a short answer, not our error text", async () => {
  await anyone().post("/api/account").set("content-type", "application/json").send("{broken").expect(400);
  await anyone().post("/api/account").send({ photo: "x".repeat(150_000) }).expect(413);
  await anyone().get("/api/nothing-here").expect(404);
});
