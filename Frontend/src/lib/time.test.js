import assert from "node:assert/strict";
import test from "node:test";
import { clock, day } from "./time.js";

test("times are written as minutes and seconds", () => {
  assert.equal(clock(0), "0:00");
  assert.equal(clock(59.9), "0:59");
  assert.equal(clock(75), "1:15");
  assert.equal(clock(600), "10:00");
  assert.equal(clock(NaN), "0:00");
  assert.equal(clock(-3), "0:00");
});

test("the ends of a part also show tenths", () => {
  assert.equal(clock(32.6, true), "0:32.6");
  assert.equal(clock(33, true), "0:33");
  assert.equal(clock(59.96, true), "1:00");
});

test("a day is written the way it is said here", () => {
  assert.equal(day(new Date(2027, 0, 3, 9).toISOString()), "3 January");
});
