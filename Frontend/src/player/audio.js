// The one <audio> of the site, and everything that can be done with it. It lives
// outside React, so the music goes on while pages come and go.
import { useEffect, useEffectEvent } from "react";
import toast from "react-hot-toast";
import { listReady, moved, playerChanged, selectSong, shuffleSet, songStarted } from "./playerSlice.js";

const audio = new Audio();
const RESTART_AFTER = 3; // "previous" goes to the start of the song first, like on a CD player
const LAST_SECONDS = 10;
const GIVE_UP_AFTER = 3;

let store;
let startAt = 0;
let failures = 0;
let goOnFrom = 0; // after the connection was lost
let usualSpeed = 1; // the speed from before a part was practised
const player = () => store.getState().player;
const change = (values) => store.dispatch(playerChanged(values));

// ---- where the song is
// This changes many times a second. In Redux it would redraw the page every time,
// so the few places that show it listen here and change only themselves.
const listeners = new Set();
const songLength = () => (Number.isFinite(audio.duration) ? audio.duration : player().length);
const tellTime = () => listeners.forEach((listener) => listener(audio.currentTime, songLength()));

// "drawing" is what the time is shown on. When it changes, the time is shown again.
export const useTime = (show, drawing) => {
  const onMove = useEffectEvent(show);
  useEffect(() => {
    const listener = (time, length) => onMove(time, length);
    listeners.add(listener);
    listener(audio.currentTime, songLength());
    return () => listeners.delete(listener);
  }, [drawing]);
};

const repeatPart = () => {
  const { part } = player();
  if (part && !audio.seeking && (audio.currentTime >= part.end || audio.currentTime < part.start - 0.3)) {
    audio.currentTime = part.start;
  }
};

// The browser reports the time only about four times a second, and by then a part
// has run on too far. So while the song plays we look on every frame.
let frame;
const everyFrame = () => {
  repeatPart();
  tellTime();
  if (!audio.paused) frame = requestAnimationFrame(everyFrame);
};

// ---- starting and stopping
const start = async () => {
  try {
    await audio.play();
  } catch (error) {
    // The browser wants a click first. Other problems arrive as an "error" event,
    // and an AbortError only means that another song was chosen meanwhile.
    if (error.name === "NotAllowedError") change({ status: "paused" });
  }
};

const load = (from = 0) => {
  const song = selectSong(store.getState());
  startAt = from;
  goOnFrom = 0;
  audio.src = song.audio;
  audio.defaultPlaybackRate = player().speed; // loading a song sets the speed back to this
  audio.playbackRate = player().speed;
  tellTime();
  start();
  if ("mediaSession" in navigator) {
    // The name on the lock screen, and for the buttons on headphones.
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.name,
      artist: song.artist,
      artwork: song.cover ? [{ src: song.cover }] : [],
    });
  }
};

// A slow speed belongs to the part. When the part ends, the usual speed comes back.
const endPart = () => {
  if (!player().part) return;
  change({ part: null });
  store.dispatch(setSpeed(usualSpeed));
};

// Plays "songs[index]" and then goes on with the rest of the list.
export const playList = (songs, index, { part, speed } = {}) => (dispatch) => {
  endPart();
  usualSpeed = player().speed;
  dispatch(songStarted({ songs, index, part, shuffle: player().shuffle && !part }));
  if (speed) dispatch(playerChanged({ speed }));
  failures = 0;
  load(part?.start);
};

export const prepareList = (songs) => (dispatch) => dispatch(listReady(songs));

export const togglePlay = () => () => {
  if (!player().songs.length) return;
  if (!audio.src || audio.error) {
    failures = 0;
    load(goOnFrom);
  } else if (audio.paused) start();
  else audio.pause();
};

export const skip = (step) => (dispatch) => {
  if (!player().songs.length) return;
  endPart();
  if (step < 0 && audio.currentTime > RESTART_AFTER) {
    dispatch(seek(0));
    return;
  }
  dispatch(moved(step));
  load();
};

export const seek = (seconds) => () => {
  if (!audio.src) return;
  audio.currentTime = Math.min(Math.max(seconds, 0), songLength());
  tellTime();
};

// ---- settings
export const setSpeed = (speed) => (dispatch) => {
  audio.defaultPlaybackRate = speed;
  audio.playbackRate = speed; // browsers keep the pitch the same, which is what practice needs
  dispatch(playerChanged({ speed }));
};

export const setVolume = (volume) => (dispatch) => {
  audio.volume = volume;
  audio.muted = volume === 0;
  dispatch(playerChanged({ volume, muted: volume === 0 }));
};

export const toggleMute = () => (dispatch) => {
  const muted = !player().muted;
  const volume = player().volume || 0.6; // unmuting at zero would still be silent
  audio.muted = muted;
  audio.volume = volume;
  dispatch(playerChanged({ muted, volume: muted ? player().volume : volume }));
};

export const toggleRepeat = () => (dispatch) => dispatch(playerChanged({ repeat: !player().repeat }));

export const toggleShuffle = () => (dispatch) => {
  const { songs, order, at, shuffle } = player();
  dispatch(shuffleSet({ songs, index: order[at], on: !shuffle }));
};

// ---- practising a part
// You notice a hard line after hearing it, so practice starts with the last seconds.
export const practiseLastSeconds = () => (dispatch) => {
  const now = audio.currentTime;
  const from = Math.max(0, Math.floor(now) - LAST_SECONDS);
  const to = Math.min(songLength(), Math.max(Math.ceil(now), from + LAST_SECONDS));
  usualSpeed = player().speed;
  dispatch(playerChanged({ part: { start: from, end: to } }));
  if (!audio.src) return load(from);
  dispatch(seek(from));
  if (audio.paused) start();
};

export const changePart = (values) => (dispatch) => {
  const part = { ...player().part, ...values };
  const tenths = (seconds) => Math.round(seconds * 10) / 10;
  part.start = Math.max(0, tenths(part.start));
  part.end = Math.min(songLength(), tenths(part.end));
  if (part.end - part.start >= 1) dispatch(playerChanged({ part }));
};

export const hearPartAgain = () => (dispatch) => dispatch(seek(player().part.start));

export const stopPractising = () => () => endPart();

// ---- what the browser tells us
const NETWORK_ERROR = 2; // MediaError.MEDIA_ERR_NETWORK: the song had started to load
const couldNotLoad = () => {
  if (!audio.src) return;
  // Without a connection the next song would fail as well. Stay on this one, with its
  // part, and go on from the same place when play is pressed again.
  if (audio.error?.code === NETWORK_ERROR || !navigator.onLine) {
    goOnFrom = startAt || audio.currentTime;
    change({ status: "paused" });
    toast.error("The connection was lost. Press play to go on from here.");
    return;
  }
  const song = selectSong(store.getState());
  failures += 1;
  if (failures >= GIVE_UP_AFTER || player().songs.length < 2) {
    change({ status: "paused" });
    toast.error("The songs cannot be reached right now. Check your connection and press play again.");
    return;
  }
  toast.error(`“${song.name}” cannot be loaded, so the next song plays.`);
  endPart();
  store.dispatch(moved(1));
  load();
};

export const connectAudio = (theStore) => {
  store = theStore;
  audio.addEventListener("loadedmetadata", () => {
    if (startAt) audio.currentTime = startAt;
    startAt = 0;
    change({ length: songLength() });
  });
  audio.addEventListener("playing", () => {
    failures = 0;
    change({ status: "playing" });
    cancelAnimationFrame(frame); // "playing" also comes after every jump, and one loop is enough
    everyFrame();
  });
  audio.addEventListener("waiting", () => change({ status: "loading" }));
  audio.addEventListener("pause", () => change({ status: "paused" }));
  audio.addEventListener("seeked", tellTime);
  audio.addEventListener("error", couldNotLoad);
  // In a hidden tab the browser stops drawing frames, but this still comes.
  audio.addEventListener("timeupdate", () => {
    repeatPart();
    tellTime();
  });
  audio.addEventListener("ended", () => {
    const { part, repeat } = player();
    if (part || repeat) {
      audio.currentTime = part?.start ?? 0;
      start();
    } else {
      store.dispatch(skip(1));
    }
  });

  const buttons = {
    play: togglePlay,
    pause: togglePlay,
    nexttrack: () => skip(1),
    previoustrack: () => skip(-1),
  };
  for (const [name, action] of Object.entries(buttons)) {
    navigator.mediaSession?.setActionHandler(name, () => store.dispatch(action()));
  }
};
