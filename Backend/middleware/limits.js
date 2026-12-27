import rateLimit from "express-rate-limit";

// Slows down password guessing and spam. Each server copy counts on its own. The count
// is for an internet address, and a whole hostel or class can share one, so keep the
// numbers high enough for a room full of people.
export const limitTo = (max, minutes, options) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === "test",
    message: { message: "Too many tries. Please wait a few minutes." },
    ...options,
  });
