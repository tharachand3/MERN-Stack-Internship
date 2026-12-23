import assert from "node:assert/strict";
import test from "node:test";
import { braid, mugguFor } from "./muggu.js";

const ids = Array.from({ length: 120 }, (_, index) => `song-${index}`);

test("every muggu is one line that closes", () => {
  for (const id of ids) {
    const { lines, path, dots } = mugguFor(id);
    assert.equal(lines, 1, id);
    assert.match(path, /^M/);
    assert.match(path, /Z$/i, "the line comes back to where it started");
    assert.ok(dots.length >= 5);
  }
});

test("a song always gets the same muggu, and songs differ", () => {
  assert.equal(mugguFor("desh").path, mugguFor("desh").path);
  const different = new Set(ids.map((id) => mugguFor(id).path));
  assert.ok(different.size > 80, `only ${different.size} different drawings`);
});

test("every dot lies inside the picture", () => {
  for (const id of ids) {
    const { width, height, dots } = mugguFor(id);
    for (const { x, y } of dots) assert.ok(x > 0 && x < width && y > 0 && y < height, id);
  }
});

test("the timeline has as many dots as asked for", () => {
  for (const count of [8, 17, 40]) assert.equal(braid(count, { unit: 9, margin: 2 }).dots.length, count);
});
