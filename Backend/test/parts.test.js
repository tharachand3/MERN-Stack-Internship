import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { anyone, signedUp, start, stop } from "./helpers.js";

before(start);
after(stop);

const pallavi = { songId: "ninnukori", name: "Pallavi", start: 12.5, end: 31, speed: 0.75 };

test("a practice part is saved with its song, and only its owner sees it", async () => {
  await anyone().post("/api/parts").send(pallavi).expect(401);
  const { person } = await signedUp("Asha");
  const other = (await signedUp("Bala")).person;

  const { part } = (await person.post("/api/parts").send(pallavi).expect(201)).body;
  assert.equal(part.song.name, "Ninnukori");
  assert.deepEqual([part.start, part.end, part.speed], [12.5, 31, 0.75]);

  assert.equal((await person.get("/api/parts").expect(200)).body.parts.length, 1);
  assert.equal((await other.get("/api/parts").expect(200)).body.parts.length, 0);
  await other.delete(`/api/parts/${part.id}`).expect(404);
  await person.delete(`/api/parts/${part.id}`).expect(200);
  await person.delete(`/api/parts/${part.id}`).expect(404);
});

test("a part has to make sense", async () => {
  const { person } = await signedUp("Chitra");
  const cases = [
    [{ start: 20, end: 20.5 }, /at least one second/],
    [{ start: 30, end: 10 }, /at least one second/],
    [{ start: 370, end: 500 }, /inside the song/],
    [{ start: -3 }, /before the song/],
    [{ name: "  " }, /a name/],
    [{ name: "x".repeat(61) }, /60 letters/],
    [{ speed: 7 }, /speed/],
  ];
  for (const [change, message] of cases) {
    const { body } = await person.post("/api/parts").send({ ...pallavi, ...change }).expect(400);
    assert.match(body.message, message);
  }
  await person.post("/api/parts").send({ ...pallavi, start: "abc" }).expect(400);
  await person.post("/api/parts").send({ ...pallavi, songId: "no-such-song" }).expect(404);
  await person.delete("/api/parts/not-an-id").expect(400);
});
