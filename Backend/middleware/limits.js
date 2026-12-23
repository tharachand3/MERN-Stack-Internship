import rateLimit from "express-rate-limit";

// Slows down password guessing and spam. Each server copy counts on its own.
export const limitTo = (max, minutes) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === "test",
    message: { message: "Too many tries. Please wait a few minutes." },
  });
