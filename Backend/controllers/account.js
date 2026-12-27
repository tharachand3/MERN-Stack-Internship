import { features, frontendUrl } from "../config/env.js";
import { HttpError, route } from "../middleware/errors.js";
import { signIn, signOut } from "../middleware/session.js";
import { Part } from "../models/part.js";
import { MOST_FAVOURITES, User } from "../models/user.js";
import { sendResetLink } from "../services/mail.js";

const GUEST_DAYS = 7;

// Only plain text is accepted. Without this, a request could send a database
// command such as {"$gt": ""} in place of an email.
const text = (value) => (typeof value === "string" ? value.trim() : "");

const answer = (res, user, status = 200) => res.status(status).json({ user: user.toPublic() });

// Guests' things delete themselves. This keeps them once the guest has an account.
const keepForGood = (parts, owner) =>
  Part.updateMany(parts, { $set: { user: owner._id }, $unset: { expiresAt: 1 } });

// Signing in as somebody else would leave a guest's things where nobody can reach
// them, so they come along. Songs beyond the limit stay out: a full list must not
// keep anybody from signing in.
const bringGuestThings = async (guest, user) => {
  if (!guest?.isGuest) return;
  const known = new Set(user.favourites.map((song) => song.id));
  const added = guest.favourites.filter((song) => !known.has(song.id));
  user.favourites.push(...added.slice(0, MOST_FAVOURITES - user.favourites.length));
  await user.save();
  await keepForGood({ user: guest._id }, user);
  await guest.deleteOne();
};

// GET /api/account - who is signed in? The answer may be "nobody".
export const whoAmI = (req, res) => res.json({ user: req.user?.toPublic() ?? null });

// POST /api/account/guest - save songs without signing up.
export const startAsGuest = route(async (req, res) => {
  if (req.user) return answer(res, req.user);
  const expiresAt = new Date(Date.now() + GUEST_DAYS * 24 * 60 * 60 * 1000);
  const guest = await User.create({ name: "Guest", isGuest: true, expiresAt });
  signIn(res, guest, GUEST_DAYS);
  answer(res, guest, 201);
});

// POST /api/account - a guest who signs up keeps everything they saved.
export const signUp = route(async (req, res) => {
  if (req.user && !req.user.isGuest) throw new HttpError(409, "You are already signed in");
  const user = req.user ?? new User();
  user.set({
    name: text(req.body.name),
    email: text(req.body.email),
    password: req.body.password,
    photo: text(req.body.photo) || undefined,
    isGuest: false,
    expiresAt: undefined,
  });
  await user.save();
  await keepForGood({ user: user._id }, user);
  signIn(res, user);
  answer(res, user, 201);
});

// POST /api/account/session
export const logIn = route(async (req, res) => {
  const email = text(req.body.email).toLowerCase();
  if (!email || !text(req.body.password)) throw new HttpError(400, "Please enter your email and password");

  const user = await User.findOne({ email }).select("+password");
  // The same answer for both cases, so nobody can test which emails exist.
  if (!user || !(await user.hasPassword(req.body.password))) {
    throw new HttpError(401, "Wrong email or password");
  }

  await bringGuestThings(req.user, user);
  signIn(res, user);
  answer(res, user);
});

// DELETE /api/account/session
export const logOut = (req, res) => {
  signOut(res);
  res.json({ user: null });
};

// Compares on a second copy of the user. Putting the saved hash on the copy that
// is about to be saved would look like a new password, and it would be hashed again.
const confirmPassword = async (user, password) => {
  const saved = await User.findById(user._id).select("+password");
  if (!(await saved.hasPassword(password))) throw new HttpError(403, "The current password is not correct");
};

// PATCH /api/account - name, photo, email or password. The last two need the current password.
export const changeAccount = route(async (req, res) => {
  const { user, body } = req;
  if (user.isGuest) throw new HttpError(403, "Sign up first, then you can change your account");

  const email = text(body.email).toLowerCase();
  const newEmail = email && email !== user.email;
  if (newEmail || body.newPassword) await confirmPassword(user, body.currentPassword);

  if (text(body.name)) user.name = text(body.name);
  if (newEmail) user.email = email;
  if (typeof body.photo === "string") user.photo = body.photo || undefined;
  if (body.newPassword) user.password = body.newPassword;
  await user.save();
  signIn(res, user); // a new password signs out every other browser, but not this one
  answer(res, user);
});

// POST /api/account/forgot
export const forgotPassword = route(async (req, res) => {
  if (!features().passwordReset) throw new HttpError(503, "Password emails are not set up on this server");
  const user = await User.findOne({ email: text(req.body.email).toLowerCase(), isGuest: false });
  if (user) {
    const token = user.makeResetToken();
    await user.save();
    await sendResetLink(user, `${frontendUrl()}/reset-password/${token}`);
  }
  // The same answer either way, so nobody can test which emails exist.
  res.json({ message: "If this email has an account, a link is on its way." });
});

// POST /api/account/reset
export const resetPassword = route(async (req, res) => {
  const user = await User.withResetToken(text(req.body.token));
  if (!user) throw new HttpError(400, "This link has expired. Please ask for a new one.");
  user.set({ password: req.body.password, resetToken: undefined, resetExpiresAt: undefined });
  await user.save();
  await bringGuestThings(req.user, user);
  signIn(res, user);
  answer(res, user);
});
