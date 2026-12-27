import assert from "node:assert/strict";
import test from "node:test";
import { braid, mugguFor } from "./muggu.js";

const ids = Array.from({ length: 120 }, (_, index) => `song-${index}`);

// "Z" would close any drawing with a straight line, so look at the curves themselves:
// four quarter turns for each dot, and the last one ends where the first one began.
const isOneWovenLine = ({ lines, path, dots }, message) => {
  assert.equal(lines, 1, message);
  assert.equal(path.match(/C/g).length, 4 * dots.length, message);
  const numbers = path.match(/-?[\d.]+/g);
  assert.deepEqual(numbers.slice(-2), numbers.slice(0, 2), message);
};

test("every muggu is one line around every dot, and it closes", () => {
  for (const id of ids) {
    const muggu = mugguFor(id);
    assert.ok(muggu.dots.length >= 5);
    isOneWovenLine(muggu, id);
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

test("the timeline has as many dots as asked for, with one line woven around them", () => {
  for (const count of [8, 17, 40]) {
    const row = braid(count, { unit: 9, margin: 2 });
    assert.equal(row.dots.length, count);
    isOneWovenLine(row, `${count} dots`);
  }
});
