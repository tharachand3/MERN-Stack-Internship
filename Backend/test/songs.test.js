import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, beforeEach, test } from "node:test";
import { anyone, browser, start, stop } from "./helpers.js";
import { builtInSongs } from "../data/songs.js";
import { MOST_FAVOURITES, User } from "../models/user.js";
import { MOODS } from "../services/songs.js";

// A pretend Jamendo. Each test decides what it answers and counts the questions.
let asked = [];
let reply;
const track = {
  id: "77", name: "Evening Rain", artist_name: "Someone", album_name: "Weather", duration: "201",
  audio: "https://example.com/77.mp3", image: "https://example.com/77.jpg",
  shareurl: "https://www.jamendo.com/track/77", license_ccurl: "http://creativecommons.org/licenses/by-nc-sa/3.0/",
};
const success = (results) => ({ headers: { status: "success" }, results });
const fakeJamendo = createServer((req, res) => {
  asked.push(new URL(req.url, "http://fake").searchParams);
  res.end(JSON.stringify(reply));
});

before(async () => {
  await start();
  await new Promise((resolve) => fakeJamendo.listen(0, "127.0.0.1", resolve));
  process.env.JAMENDO_URL = `http://127.0.0.1:${fakeJamendo.address().port}/`;
});
after(async () => {
  fakeJamendo.close();
  await stop();
});
beforeEach(() => {
  asked = [];
  reply = success([track]);
  delete process.env.JAMENDO_CLIENT_ID;
});

const songs = async (query = {}) => (await anyone().get("/api/songs").query(query).expect(200)).body.songs;

test("every built-in song has a name, a credit, a licence and a safe address", () => {
  const ids = new Set(builtInSongs.map((song) => song.id));
  assert.equal(ids.size, builtInSongs.length);
  for (const song of builtInSongs) {
    assert.ok(song.name && song.artist && song.licence && song.seconds > 30, song.id);
    assert.ok(song.moods.length && song.moods.every((mood) => mood in MOODS), song.id);
    for (const address of [song.audio, song.page, song.licencePage]) assert.match(address, /^https:\/\//, song.id);
  }
});

test("without any key there are songs for every mood", async () => {
  assert.equal((await songs()).length, builtInSongs.length);
  for (const mood of Object.keys(MOODS)) assert.ok((await songs({ mood })).length >= 2, mood);
  assert.equal(asked.length, 0);
  await anyone().get("/api/songs").query({ mood: "constructor" }).expect(404);
});

test("search looks at the name, the artist and the description", async () => {
  const names = async (search) => (await songs({ search })).map((song) => song.name);
  assert.deepEqual(await names("ninnu"), ["Ninnukori"]);
  assert.deepEqual(await names("joplin piano"), ["The Entertainer", "Maple Leaf Rag"]);
  assert.ok((await names("murthy")).length === 2);
  assert.deepEqual(await names("(("), []);
});

test("Jamendo songs come after ours, with a credit, and are asked for only once", async () => {
  process.env.JAMENDO_CLIENT_ID = "test";
  const first = await songs({ mood: "chill" });
  const added = first.at(-1);
  assert.equal(added.id, "jamendo-77");
  assert.equal(added.licence, "CC BY-NC-SA 3.0");
  assert.equal(added.page, track.shareurl);
  assert.equal(added.source, "Jamendo");
  assert.equal(asked[0].get("fuzzytags"), "chillout lounge");
  await songs({ mood: "chill" });
  assert.equal(asked.length, 1);
});

test("when Jamendo is down or the key is refused, our songs still play", async () => {
  process.env.JAMENDO_CLIENT_ID = "test";
  reply = { headers: { status: "failed", code: 11, error_message: "Your application has been suspended" }, results: [] };
  assert.ok((await songs({ mood: "happy" })).length >= 2);
  process.env.JAMENDO_URL = "http://127.0.0.1:1/";
  assert.ok((await songs({ mood: "rock" })).length >= 2);

  const kept = async (query) => (await anyone().get("/api/songs").query(query).expect(200)).headers["cache-control"];
  assert.match(await kept({ mood: "rock" }), /s-maxage=60\b/, "a short list is not kept for an hour");
  assert.match(await kept({ mood: "carnatic" }), /s-maxage=3600/, "this mood never needs Jamendo");
  const failed = await anyone().get("/api/songs").query({ search: "zzzz" }).expect(503);
  assert.match(failed.body.message, /try again/);

  const person = browser();
  await person.post("/api/account/guest").expect(201);
  assert.match((await person.put("/api/favourites/jamendo-5").expect(503)).body.message, /Jamendo does not answer/);
  process.env.JAMENDO_URL = `http://127.0.0.1:${fakeJamendo.address().port}/`;
});

test("a favourite is saved once, and its details come from the server", async () => {
  process.env.JAMENDO_CLIENT_ID = "test";
  await anyone().put("/api/favourites/desh").expect(401);
  const person = browser();
  await person.post("/api/account/guest").expect(201);
  await person.put("/api/favourites/desh").send({ audio: "https://evil.example/x.mp3" }).expect(200);
  await person.put("/api/favourites/desh").expect(200);
  const { body } = await person.put("/api/favourites/jamendo-77").expect(200);
  assert.deepEqual(body.songs.map((song) => song.id), ["jamendo-77", "desh"]);
  assert.match(body.songs[1].audio, /^https:\/\/upload\.wikimedia\.org\//);
  await person.put("/api/favourites/no-such-song").expect(404);
  const left = await person.delete("/api/favourites/desh").expect(200);
  assert.deepEqual(left.body.songs.map((song) => song.name), ["Evening Rain"]);
});

test("hearts pressed at the same moment are all kept", async () => {
  const person = browser();
  const { body } = await person.post("/api/account/guest").expect(201);
  const press = (id) => person.put(`/api/favourites/${id}`).expect(200);
  const ids = async () => (await User.findById(body.user.id)).favourites.map((song) => song.id).sort();

  await Promise.all(["desh", "hitman", "ninnukori", "sami-ninne"].map(press));
  assert.deepEqual(await ids(), ["desh", "hitman", "ninnukori", "sami-ninne"]);

  await person.delete("/api/favourites/desh").expect(200);
  await Promise.all([press("desh"), press("desh"), person.delete("/api/favourites/hitman").expect(200)]);
  assert.deepEqual(await ids(), ["desh", "ninnukori", "sami-ninne"], "the same song never comes twice");
});

test("a full list of favourites says so", async () => {
  const person = browser();
  const { body } = await person.post("/api/account/guest").expect(201);
  const song = { name: "x", artist: "x", seconds: 60, audio: "https://example.com/x.mp3" };
  const favourites = Array.from({ length: MOST_FAVOURITES }, (_, index) => ({ ...song, id: `old-${index}` }));
  await User.updateOne({ _id: body.user.id }, { favourites });
  assert.match((await person.put("/api/favourites/desh").expect(409)).body.message, /at most 500/);
  await person.delete("/api/favourites/old-7").expect(200);
  assert.equal((await person.put("/api/favourites/desh").expect(200)).body.songs.length, MOST_FAVOURITES);
});

test("the features list tells the website what is set up", async () => {
  const before = (await anyone().get("/api/features").expect(200)).body;
  assert.deepEqual(before, { accounts: true, jamendo: false, passwordReset: true });
  assert.equal((await anyone().get("/api/health").expect(200)).body.database, "ok");
});
