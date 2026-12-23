import mongoose from "mongoose";
import { savedSong } from "./song.js";

export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

// A part of a song that somebody practises, for example the first line.
const partSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    song: { type: savedSong, required: true },
    name: {
      type: String,
      required: [true, "Give this part a name"],
      trim: true,
      maxlength: [60, "The name can have at most 60 letters"],
    },
    start: { type: Number, required: true, min: [0, "The part cannot start before the song"] },
    end: {
      type: Number,
      required: true,
      validate: [
        function (end) {
          return end - this.start >= 1 && end <= this.song.seconds + 1;
        },
        "The part has to be at least one second long and end inside the song",
      ],
    },
    speed: { type: Number, default: 1, enum: { values: SPEEDS, message: "That speed is not available" } },
    expiresAt: { type: Date, expires: 0 }, // set for guests, like their account
  },
  { timestamps: true },
);

partSchema.methods.toPublic = function () {
  const { song, name, start, end, speed } = this;
  return { id: this.id, song: song.toObject(), name, start, end, speed };
};

export const Part = mongoose.model("Part", partSchema);
