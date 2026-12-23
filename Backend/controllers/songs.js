import { HttpError, route } from "../middleware/errors.js";
import { listSongs, MOODS } from "../services/songs.js";

// GET /api/songs, /api/songs?mood=chill or /api/songs?search=veena
export const getSongs = route(async (req, res) => {
  const mood = String(req.query.mood ?? "");
  const search = String(req.query.search ?? "").trim().slice(0, 80);
  if (mood && !Object.hasOwn(MOODS, mood)) throw new HttpError(404, `There is no mood called ${mood}`);

  const songs = await listSongs({ mood, search });
  // The hosting may keep this answer for an hour, so most visits never wait for Jamendo.
  res.set("Cache-Control", "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400");
  res.json({ songs });
});
