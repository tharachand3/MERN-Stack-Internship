// What the player is doing. The exact second is not in here: see audio.js.
import { createSlice } from "@reduxjs/toolkit";

const inOrder = (songs) => songs.map((_, index) => index);

// Mixes the list like a deck of cards, with the current song on top. Every song
// comes once before any song comes again.
const mixed = (songs, first) => {
  const rest = inOrder(songs).filter((index) => index !== first);
  for (let last = rest.length - 1; last > 0; last -= 1) {
    const other = Math.floor(Math.random() * (last + 1));
    [rest[last], rest[other]] = [rest[other], rest[last]];
  }
  return [first, ...rest];
};

const slice = createSlice({
  name: "player",
  initialState: {
    songs: [], // the list we are playing
    order: [], // the order to play it in, as positions in "songs"
    at: 0, // where we are in "order"
    status: "idle", // idle, loading, playing or paused
    length: 0, // seconds, known once the song has loaded
    part: null, // { start, end } while a part repeats
    shuffle: false,
    repeat: false,
    speed: 1,
    volume: 1,
    muted: false,
  },
  reducers: {
    // Puts a list on the player without starting it.
    listReady: (state, { payload: songs }) => {
      if (state.status !== "idle" || !songs.length) return;
      Object.assign(state, { songs, order: inOrder(songs), at: 0, length: songs[0].seconds });
    },
    songStarted: {
      prepare: ({ songs, index, part = null, shuffle }) => ({
        payload: { songs, part, order: shuffle ? mixed(songs, index) : inOrder(songs), at: shuffle ? 0 : index },
      }),
      reducer: (state, { payload }) => {
        Object.assign(state, payload, { status: "loading" });
        state.length = state.songs[state.order[state.at]].seconds;
      },
    },
    moved: (state, { payload: step }) => {
      const count = state.order.length;
      state.at = (state.at + step + count) % count;
      Object.assign(state, { status: "loading", part: null, length: state.songs[state.order[state.at]].seconds });
    },
    shuffleSet: {
      prepare: ({ songs, index, on }) => ({ payload: { on, order: on ? mixed(songs, index) : inOrder(songs) } }),
      reducer: (state, { payload: { on, order } }) => {
        state.at = order.indexOf(state.order[state.at]);
        Object.assign(state, { order, shuffle: on });
      },
    },
    playerChanged: (state, { payload }) => Object.assign(state, payload),
  },
});

export const { listReady, songStarted, moved, shuffleSet, playerChanged } = slice.actions;
export const selectPlayer = (state) => state.player;
export const selectSong = ({ player }) => player.songs[player.order[player.at]];
export default slice.reducer;
