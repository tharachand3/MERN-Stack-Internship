import { HttpError, route } from "../middleware/errors.js";
import { Part } from "../models/part.js";
import { findSong } from "../services/songs.js";

const MOST_PARTS = 300;

const songOrError = async (id) => {
  const song = await findSong(id);
  if (!song) throw new HttpError(404, "That song is not in the list any more");
  return song;
};

const sendFavourites = (res, user) => res.json({ songs: user.favourites.toObject() });

// GET /api/favourites
export const getFavourites = (req, res) => sendFavourites(res, req.user);

// PUT /api/favourites/:songId - sending it twice changes nothing.
export const addFavourite = route(async (req, res) => {
  const { user } = req;
  if (!user.favourites.some((song) => song.id === req.params.songId)) {
    user.favourites.unshift(await songOrError(req.params.songId));
    await user.save();
  }
  sendFavourites(res, user);
});

// DELETE /api/favourites/:songId
export const removeFavourite = route(async (req, res) => {
  const { user } = req;
  user.favourites = user.favourites.filter((song) => song.id !== req.params.songId);
  await user.save();
  sendFavourites(res, user);
});

// GET /api/parts
export const getParts = route(async (req, res) => {
  const parts = await Part.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ parts: parts.map((part) => part.toPublic()) });
});

// POST /api/parts
export const addPart = route(async (req, res) => {
  const { songId, name, start, end, speed } = req.body;
  if ((await Part.countDocuments({ user: req.user._id })) >= MOST_PARTS) {
    throw new HttpError(409, `You can keep at most ${MOST_PARTS} parts. Remove one first.`);
  }
  const part = await Part.create({
    user: req.user._id,
    song: await songOrError(songId),
    name,
    start,
    end,
    speed,
    expiresAt: req.user.expiresAt,
  });
  res.status(201).json({ part: part.toPublic() });
});

// DELETE /api/parts/:id
export const removePart = route(async (req, res) => {
  const { deletedCount } = await Part.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!deletedCount) throw new HttpError(404, "That part was already removed");
  res.json({ id: req.params.id });
});
