import { builtInSongs } from "../data/songs.js";
import { HttpError } from "../middleware/errors.js";
import { jamendo } from "./jamendo.js";

// Our moods, and the words Jamendo should look for. It has no good tag for Carnatic music.
export const MOODS = {
  carnatic: null,
  chill: "chillout lounge",
  happy: "happy",
  relaxing: "relaxing calm",
  workout: "energetic sport",
  rock: "rock",
};

// If Jamendo is slow or down, the visitor still gets the songs that come with the site.
// "complete" says if the list is all there is, so that a short list is not kept for long.
const withJamendo = async (ours, question) => {
  try {
    return { songs: [...ours, ...(await question)], complete: true };
  } catch (error) {
    console.error("Jamendo did not answer:", error.message);
    return { songs: ours, complete: false };
  }
};

const simple = (text) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, "");

export const listSongs = async ({ mood, search }) => {
  if (search) {
    const words = simple(search).split(" ").filter(Boolean);
    const found = builtInSongs.filter((song) => {
      const text = simple(`${song.name} ${song.artist} ${song.about ?? ""} ${song.moods.join(" ")}`);
      return words.length > 0 && words.every((word) => text.includes(word));
    });
    return withJamendo(found, jamendo.search(search));
  }
  if (mood) {
    const fitting = builtInSongs.filter((song) => song.moods.includes(mood));
    return withJamendo(fitting, MOODS[mood] ? jamendo.mood(MOODS[mood]) : []);
  }
  return withJamendo(builtInSongs, jamendo.popular());
};

// Saving a song looks it up here. The browser sends only the id, so nobody can
// save an address or a name of their own making.
export const findSong = async (id) => {
  const text = String(id);
  if (/^jamendo-\d+$/.test(text)) {
    try {
      return await jamendo.byId(text);
    } catch (error) {
      console.error("Jamendo did not answer:", error.message);
      throw new HttpError(503, "This song cannot be saved right now, because Jamendo does not answer. Please try again.");
    }
  }
  return builtInSongs.find((song) => song.id === text);
};
