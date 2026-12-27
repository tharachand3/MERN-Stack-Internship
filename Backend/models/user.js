import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { savedSong } from "./song.js";

const notGuest = function () {
  return !this.isGuest;
};
// Slow on purpose, so a stolen database is hard to guess from. Tests use a quick one.
const HASH_ROUNDS = process.env.NODE_ENV === "test" ? 4 : 12;
export const MOST_FAVOURITES = 500;
const LARGEST_PHOTO = 60_000; // letters. The browser makes the photo 160 x 160 first.

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please enter your name"],
      trim: true,
      maxlength: [40, "The name can have at most 40 letters"],
    },
    email: {
      type: String,
      required: [notGuest, "Please enter your email"],
      unique: true,
      sparse: true, // guests have no email
      trim: true,
      lowercase: true,
      maxlength: [254, "That email is too long"],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: [notGuest, "Please choose a password"],
      minlength: [8, "The password needs at least 8 characters"],
      select: false,
    },
    photo: {
      type: String,
      maxlength: [LARGEST_PHOTO, "That photo is too large"],
      match: [/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, "Please choose a PNG, JPG or WebP photo"],
    },
    favourites: {
      type: [savedSong],
      validate: [(songs) => songs.length <= MOST_FAVOURITES, `You can keep at most ${MOST_FAVOURITES} favourites`],
    },

    // Guests can save songs without signing up. MongoDB deletes the account by
    // itself when expiresAt has passed (a "TTL index").
    isGuest: { type: Boolean, default: false },
    expiresAt: { type: Date, expires: 0 },

    passwordChangedAt: Date,
    resetToken: { type: String, select: false },
    resetExpiresAt: { type: Date, select: false },
  },
  { timestamps: true },
);

userSchema.pre("save", async function () {
  if (!this.password || !this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, HASH_ROUNDS);
  // One second back, so the sign-in made right after this still counts.
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
});

userSchema.methods.hasPassword = function (candidate) {
  return bcrypt.compare(String(candidate ?? ""), this.password || "");
};

const hash = (token) => crypto.createHash("sha256").update(String(token)).digest("hex");

// The email gets the real token. The database only keeps its hash, so a leaked
// database cannot be used to reset passwords.
userSchema.methods.makeResetToken = function () {
  const token = crypto.randomBytes(32).toString("hex");
  this.resetToken = hash(token);
  this.resetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  return token;
};

userSchema.statics.withResetToken = function (token) {
  return this.findOne({ resetToken: hash(token), resetExpiresAt: { $gt: new Date() } });
};

// What the website may know about the person who is signed in.
userSchema.methods.toPublic = function () {
  const { name, email, photo, isGuest, expiresAt } = this;
  return { id: this.id, name, email, photo, isGuest, expiresAt }; // only a guest has expiresAt
};

export const User = mongoose.model("User", userSchema);
