import jwt from "jsonwebtoken";
import { isProduction } from "../config/env.js";
import { connectDatabase } from "../config/database.js";
import { User } from "../models/user.js";
import { HttpError, route } from "./errors.js";

const COOKIE = "rythmpaata";
const DAY = 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: true, // JavaScript on the page cannot read it
  secure: isProduction(),
  sameSite: "lax", // other websites cannot send requests with it
});

export const signIn = (res, user, days = 30) => {
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: `${days}d` });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: days * DAY });
};

export const signOut = (res) => res.clearCookie(COOKIE, cookieOptions());

// Finds the person behind the cookie, or explains what is wrong with it.
const whoIs = async (req) => {
  const token = req.cookies[COOKIE];
  if (!token) throw new HttpError(401, "Please sign in first");

  const { id, iat } = jwt.verify(token, process.env.JWT_SECRET);
  await connectDatabase();
  const user = await User.findById(id);
  if (!user) throw new HttpError(401, "This account no longer exists. Please sign in again.");
  if (user.passwordChangedAt && iat < Math.floor(user.passwordChangedAt / 1000)) {
    throw new HttpError(401, "Your password was changed. Please sign in again.");
  }
  return user;
};

// Put this before every route that needs somebody to be signed in.
export const signedIn = route(async (req, res, next) => {
  req.user = await whoIs(req);
  next();
});

// For routes that work either way: req.user stays empty when nobody is signed in.
export const maybeSignedIn = route(async (req, res, next) => {
  try {
    req.user = await whoIs(req);
  } catch (error) {
    const nobody = error.status === 401 || error instanceof jwt.JsonWebTokenError;
    if (!nobody) throw error;
  }
  next();
});
