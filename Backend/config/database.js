import mongoose from "mongoose";
import { HttpError } from "../middleware/errors.js";

// The hosting starts several short-lived copies of this server. Keeping the
// promise here means each copy connects once and every request reuses it.
let connecting = null;

export const connectDatabase = async () => {
  const uri = process.env.MONGODB_URI || process.env.DB_URI;
  if (!uri) throw new HttpError(503, "Saving is not set up on this server yet. You can still play songs.");

  if (!connecting) {
    const namesADatabase = /^mongodb(\+srv)?:\/\/[^/]+\/[^?]+/.test(uri);
    connecting = mongoose.connect(uri, {
      dbName: namesADatabase ? undefined : "rythmpaata",
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 5,
    });
  }

  try {
    await connecting;
  } catch (error) {
    connecting = null; // let the next request try again
    console.error("Database connection failed:", error.message);
    throw new HttpError(503, "Saved songs cannot be reached right now. You can still play songs.");
  }
};
