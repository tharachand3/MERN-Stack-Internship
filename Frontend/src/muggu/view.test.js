import assert from "node:assert/strict";
import test from "node:test";
import { viewOf } from "./view.js";

const LENGTH = 379;
const tenth = (seconds) => Math.round(seconds * 10) / 10;

// A range input can only stand on "from" plus a number of steps, so the browser
// moves the value to the closest one. This is what an arrow key ends up with.
const press = (part, end, by) => {
  const { from } = viewOf(part, LENGTH);
  const shown = from + Math.round((part[end] - from) / 0.1) * 0.1;
  const moved = { ...part, [end]: tenth(shown + by) };
  const next = viewOf(moved, LENGTH);
  const settled = next.from + Math.round((moved[end] - next.from) / 0.1 + 1e-6) * 0.1;
  return { ...moved, [end]: tenth(settled) };
};

test("without a part the timeline shows the whole song", () => {
  assert.deepEqual(viewOf(null, LENGTH), { from: 0, to: LENGTH });
  assert.deepEqual(viewOf(null, 0), { from: 0, to: 1 });
});

test("with a part there is room on both sides, but never outside the song", () => {
  assert.deepEqual(viewOf({ start: 36, end: 47 }, LENGTH), { from: 30, to: 53 });
  assert.deepEqual(viewOf({ start: 2, end: 12 }, LENGTH), { from: 0, to: 17 });
  assert.deepEqual(viewOf({ start: 370, end: 378 }, LENGTH), { from: 365, to: LENGTH });
});

test("the arrow keys move a handle one tenth at a time, for short and long parts", () => {
  for (const seconds of [4, 10, 11, 12.3, 25, 60]) {
    for (const end of ["start", "end"]) {
      for (const by of [0.1, -0.1]) {
        let part = { start: 100, end: 100 + seconds };
        const first = part[end];
        for (let count = 0; count < 8; count += 1) part = press(part, end, by);
        assert.equal(part[end], tenth(first + 8 * by), `${end} of ${seconds} seconds, by ${by}`);
      }
    }
  }
});
