import mongoose from "mongoose";

// A copy of a song, kept with a favourite or a practice part, so saved things
// still show their name and credit when the song list changes.
export const savedSong = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    artist: { type: String, required: true },
    about: String,
    seconds: { type: Number, required: true },
    audio: { type: String, required: true },
    page: String, // where the song comes from, for the credit
    source: String,
    licence: String,
    licencePage: String,
    cover: String,
  },
  { _id: false, id: false },
);
