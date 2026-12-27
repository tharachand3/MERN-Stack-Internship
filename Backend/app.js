import { features } from "./config/env.js";
import cookieParser from "cookie-parser";
import express from "express";
import { connectDatabase } from "./config/database.js";
import * as account from "./controllers/account.js";
import * as saved from "./controllers/saved.js";
import { getSongs } from "./controllers/songs.js";
import { notFound, route, sendError } from "./middleware/errors.js";
import { onlyFromOurPages } from "./middleware/origin.js";
import { limitTo } from "./middleware/limits.js";
import { maybeSignedIn, signedIn } from "./middleware/session.js";
import { User } from "./models/user.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(onlyFromOurPages, express.json({ limit: "100kb" }), cookieParser());

// ---- works without a database, so visitors can always listen
app.get("/api/features", (req, res) => res.json(features()));
app.get("/api/songs", getSongs);
app.get("/api/account", maybeSignedIn, account.whoAmI);
app.delete("/api/account/session", account.logOut);

// ---- everything below needs the database
app.use(
  "/api",
  route(async (req, res, next) => {
    await connectDatabase();
    next();
  }),
);

app.get(
  "/api/health",
  route(async (req, res) => {
    await User.exists({});
    res.json({ database: "ok", ...features() });
  }),
);

app.post("/api/account", limitTo(100, 60), maybeSignedIn, account.signUp);
app.patch("/api/account", limitTo(30, 15), signedIn, account.changeAccount);
app.post("/api/account/guest", limitTo(200, 60), maybeSignedIn, account.startAsGuest);
// Only wrong passwords count, so a class that signs in together is not stopped.
app.post("/api/account/session", limitTo(15, 15, { skipSuccessfulRequests: true }), maybeSignedIn, account.logIn);
app.post("/api/account/forgot", limitTo(5, 60), account.forgotPassword);
app.post("/api/account/reset", limitTo(10, 60), maybeSignedIn, account.resetPassword);

app.get("/api/favourites", signedIn, saved.getFavourites);
app.put("/api/favourites/:songId", signedIn, saved.addFavourite);
app.delete("/api/favourites/:songId", signedIn, saved.removeFavourite);

app.get("/api/parts", signedIn, saved.getParts);
app.post("/api/parts", signedIn, saved.addPart);
app.delete("/api/parts/:id", signedIn, saved.removePart);

app.use(notFound);
app.use(sendError);

export default app;
