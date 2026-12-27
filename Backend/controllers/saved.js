import { HttpError, route } from "../middleware/errors.js";
import { Part } from "../models/part.js";
import { MOST_FAVOURITES, User } from "../models/user.js";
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

// Both changes below are one step inside MongoDB. Loading the list, changing it here
// and saving it back would lose one of two hearts that are pressed close together.
const changeFavourites = (user, change, onlyIf = {}) =>
  User.findOneAndUpdate({ _id: user._id, ...onlyIf }, change, { returnDocument: "after" });

// PUT /api/favourites/:songId - sending it twice changes nothing.
export const addFavourite = route(async (req, res) => {
  const { songId } = req.params;
  const has = (user) => user.favourites.some((song) => song.id === songId);
  if (has(req.user)) return sendFavourites(res, req.user);

  const song = await songOrError(songId);
  const changed = await changeFavourites(
    req.user,
    { $push: { favourites: { $each: [song], $position: 0 } } },
    { "favourites.id": { $ne: songId }, [`favourites.${MOST_FAVOURITES - 1}`]: { $exists: false } },
  );
  // Nothing changed: either the same heart got there first, or the list is full.
  const user = changed ?? (await User.findById(req.user._id));
  if (!user || !has(user)) throw new HttpError(409, `You can keep at most ${MOST_FAVOURITES} favourites. Remove one first.`);
  sendFavourites(res, user);
});

// DELETE /api/favourites/:songId
export const removeFavourite = route(async (req, res) => {
  sendFavourites(res, await changeFavourites(req.user, { $pull: { favourites: { id: req.params.songId } } }));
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
