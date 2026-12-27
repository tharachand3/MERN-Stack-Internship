import assert from "node:assert/strict";
import test from "node:test";
import { oneAtATime } from "./oneAtATime.js";

test("two who ask at the same time share one piece of work, and the next one starts fresh", async () => {
  const share = oneAtATime();
  let started = 0;
  const work = async () => {
    started += 1;
    return started;
  };
  assert.deepEqual(await Promise.all([share(work), share(work)]), [1, 1]);
  assert.equal(await share(work), 2);
});

test("after a failure the next try is a new one", async () => {
  const share = oneAtATime();
  const fail = () => Promise.reject(new Error("no connection"));
  await assert.rejects(Promise.all([share(fail), share(fail)]), /no connection/);
  assert.equal(await share(async () => "worked"), "worked");
});
