import { HttpError, route } from "../middleware/errors.js";
import { listSongs, MOODS } from "../services/songs.js";

// GET /api/songs, /api/songs?mood=chill or /api/songs?search=veena
export const getSongs = route(async (req, res) => {
  const mood = String(req.query.mood ?? "");
  const search = String(req.query.search ?? "").trim().slice(0, 80);
  if (mood && !Object.hasOwn(MOODS, mood)) throw new HttpError(404, `There is no mood called ${mood}`);

  const { songs, complete } = await listSongs({ mood, search });
  // "Nothing found" would be wrong when nobody could look.
  if (!songs.length && !complete) throw new HttpError(503, "The search did not work this time. Please try again.");

  // The hosting may keep a complete answer for an hour, so most visits never wait for Jamendo.
  // An answer without Jamendo is kept for one minute only.
  res.set(
    "Cache-Control",
    complete ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" : "public, max-age=0, s-maxage=60",
  );
  res.json({ songs });
});
