import assert from "node:assert/strict";
import test from "node:test";
import reducer, { listReady, moved, playerChanged, selectSong, shuffleSet, songStarted } from "./playerSlice.js";

const songs = Array.from({ length: 12 }, (_, index) => ({ id: `s${index}`, seconds: 100 + index }));
const start = (options = {}) => reducer(undefined, songStarted({ songs, index: 4, ...options }));
const current = (player) => selectSong({ player }).id;

test("starting a song plays it, and next and previous follow the list", () => {
  let player = start();
  assert.equal(current(player), "s4");
  assert.equal(player.length, 104);
  player = reducer(player, moved(1));
  assert.equal(current(player), "s5");
  player = reducer(reducer(player, moved(-1)), moved(-1));
  assert.equal(current(player), "s3");
});

test("after the last song the first one comes, and the other way round", () => {
  const last = start({ index: songs.length - 1 });
  assert.equal(current(reducer(last, moved(1))), "s0");
  assert.equal(current(reducer(start({ index: 0 }), moved(-1))), "s11");
});

test("shuffle plays every song once before any song comes again", () => {
  for (let round = 0; round < 50; round += 1) {
    let player = start({ shuffle: true });
    assert.equal(current(player), "s4", "the chosen song comes first");
    const heard = new Set();
    for (let step = 0; step < songs.length; step += 1) {
      heard.add(current(player));
      player = reducer(player, moved(1));
    }
    assert.equal(heard.size, songs.length);
  }
});

test("turning shuffle on or off does not change the song that plays", () => {
  let player = start();
  player = reducer(player, shuffleSet({ songs, index: 4, on: true }));
  assert.equal(current(player), "s4");
  player = reducer(player, moved(1));
  const now = current(player);
  player = reducer(player, shuffleSet({ songs, index: player.order[player.at], on: false }));
  assert.equal(current(player), now);
  assert.deepEqual(player.order, songs.map((_, index) => index));
});

test("another song ends the repeated part", () => {
  const practising = reducer(start(), playerChanged({ part: { start: 10, end: 20 } }));
  assert.equal(reducer(practising, moved(1)).part, null);
});

test("a new list does not replace the song that plays", () => {
  const other = [{ id: "other", seconds: 5 }];
  assert.equal(current(reducer(undefined, listReady(other))), "other");
  assert.equal(current(reducer(start(), listReady(other))), "s4");
  assert.equal(selectSong({ player: reducer(undefined, listReady([])) }), undefined);
});
