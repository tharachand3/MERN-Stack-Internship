// The player with a pretend <audio> and a pretend screen, so that every frame and
// every second is in our hands. The store and the player code are the real ones.
import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { configureStore } from "@reduxjs/toolkit";

class PretendAudio extends EventTarget {
  duration = 200;
  paused = true;
  playbackRate = 1;
  seeking = false;
  error = null;
  #time = 0;
  #src = "";
  jumps = [];

  get currentTime() {
    return this.#time;
  }
  set currentTime(seconds) {
    this.jumps.push(seconds);
    this.#time = seconds;
  }
  get src() {
    return this.#src;
  }
  set src(address) {
    this.#src = address;
    this.#time = 0;
    this.error = null;
    this.playbackRate = this.defaultPlaybackRate ?? 1;
  }
  say(name) {
    this.dispatchEvent(new Event(name));
  }
  async play() {
    this.paused = false;
    if (!online || !filesWork) return this.breakWith(4);
    this.say("loadedmetadata");
    this.say("playing");
  }
  pause() {
    this.paused = true;
    this.say("pause");
  }
  // Time goes on by itself, without a jump.
  runTo(seconds) {
    this.#time = seconds;
  }
  breakWith(code) {
    this.error = { code };
    this.say("error");
  }
}

let online = true;
let filesWork = true;
let audio;
globalThis.Audio = class extends PretendAudio {
  constructor() {
    super();
    audio = this;
  }
};
Object.defineProperty(globalThis, "navigator", { value: { get onLine() { return online; } } });
let nextFrame = null;
globalThis.requestAnimationFrame = (work) => {
  nextFrame = work;
  return 1;
};
globalThis.cancelAnimationFrame = () => {
  nextFrame = null;
};
const drawFrame = () => {
  const work = nextFrame;
  nextFrame = null;
  work?.();
};

const player = await import("./audio.js");
const { default: reducer, playerChanged, selectSong } = await import("./playerSlice.js");

const songs = ["one", "two", "three", "four"].map((id) => ({ id, name: id, artist: "x", seconds: 200, audio: `https://example.com/${id}.mp3` }));
const store = configureStore({ reducer: { player: reducer } });
player.connectAudio(store);
const now = () => store.getState().player;
const song = () => selectSong(store.getState()).id;

beforeEach(() => {
  store.dispatch(playerChanged({ part: null, repeat: false, shuffle: false }));
  store.dispatch(player.setSpeed(1));
  store.dispatch(player.playList(songs, 0));
  audio.jumps = [];
});

const practise = (start, end, options) => {
  store.dispatch(player.playList(songs, 0, { part: { start, end }, ...options }));
  audio.jumps = [];
};

test("a part turns back on the first frame after its end, not at the next time report", () => {
  practise(30, 40);
  audio.runTo(39.99);
  drawFrame();
  assert.deepEqual(audio.jumps, [], "not too early");
  audio.runTo(40.01);
  drawFrame();
  assert.deepEqual(audio.jumps, [30]);
});

test("in a hidden tab there are no frames, and the time report turns the part back", () => {
  practise(30, 40);
  nextFrame = null;
  audio.runTo(40.2);
  audio.say("timeupdate");
  assert.deepEqual(audio.jumps, [30]);
});

test("a part that touches the end of the song also repeats", () => {
  practise(190, 200);
  audio.runTo(200);
  audio.say("ended");
  assert.equal(audio.currentTime, 190);
  assert.equal(song(), "one");
});

test("when a song ends the next one plays, or the same one with repeat", () => {
  audio.say("ended");
  assert.equal(song(), "two");
  store.dispatch(player.toggleRepeat());
  audio.say("ended");
  assert.equal(song(), "two");
});

test("practice starts with the last ten seconds, and stopping lets the song go on", () => {
  audio.runTo(46.4);
  store.dispatch(player.practiseLastSeconds());
  assert.deepEqual(now().part, { start: 36, end: 47 });
  store.dispatch(player.stopPractising());
  audio.jumps = [];
  audio.runTo(47.5);
  drawFrame();
  assert.deepEqual(audio.jumps, []);
});

test("a part cannot become shorter than one second or leave the song", () => {
  practise(30, 40);
  store.dispatch(player.changePart({ end: 30.5 }));
  assert.deepEqual(now().part, { start: 30, end: 40 });
  store.dispatch(player.changePart({ start: -4, end: 999 }));
  assert.deepEqual(now().part, { start: 0, end: 200 });
});

test("when the connection is lost, the song and its part stay, and play goes on from there", () => {
  practise(30, 40);
  audio.runTo(36.5);
  audio.breakWith(2);
  assert.equal(song(), "one");
  assert.deepEqual(now().part, { start: 30, end: 40 });
  assert.equal(now().status, "paused");

  online = false; // play is pressed too early
  store.dispatch(player.togglePlay());
  assert.equal(song(), "one");
  assert.equal(now().status, "paused");

  online = true;
  store.dispatch(player.togglePlay());
  assert.equal(audio.currentTime, 36.5);
  assert.equal(now().status, "playing");
});

test("a broken file is skipped, and after three the player stops", () => {
  audio.breakWith(4);
  assert.equal(song(), "two");
  filesWork = false;
  store.dispatch(player.playList(songs, 0));
  assert.equal(song(), "three");
  assert.equal(now().status, "paused");
  filesWork = true;
});

test("a slow speed ends with its part, and a speed chosen for listening stays", () => {
  practise(30, 40, { speed: 0.5 });
  assert.equal(audio.playbackRate, 0.5);
  store.dispatch(player.playList(songs, 1));
  assert.deepEqual([audio.playbackRate, now().speed], [1, 1], "another song");

  store.dispatch(player.setSpeed(1.25));
  for (const end of [player.stopPractising(), player.skip(1), player.playList(songs, 2)]) {
    store.dispatch(player.practiseLastSeconds());
    store.dispatch(player.setSpeed(0.75));
    store.dispatch(end);
    assert.deepEqual([audio.playbackRate, now().speed, now().part], [1.25, 1.25, null]);
  }

  practise(30, 40, { speed: 0.5 });
  practise(50, 60, { speed: 0.75 });
  store.dispatch(player.stopPractising());
  assert.equal(now().speed, 1.25, "two saved parts after each other");
});
