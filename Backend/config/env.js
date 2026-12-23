import path from "node:path";
import dotenv from "dotenv";

// Tests set their own values, so they must never read the real keys.
if (process.env.NODE_ENV !== "test") {
  dotenv.config({ path: path.join(import.meta.dirname, "../.env"), quiet: true });
}

const has = (...names) => names.every((name) => Boolean(process.env[name]));

export const isProduction = () => (process.env.NODE_ENV || "").toLowerCase() === "production";

export const frontendUrl = () => {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.FRONTEND_URL || (vercel ? `https://${vercel}` : "http://localhost:5174");
  return url.replace(/\/+$/, "");
};

// What this server is able to do. The website asks for this list and hides the
// rest, so a missing key never shows up as a broken button.
export const features = () => ({
  accounts: has("JWT_SECRET") && (has("MONGODB_URI") || has("DB_URI")),
  jamendo: has("JAMENDO_CLIENT_ID"),
  passwordReset: has("EMAIL_HOST", "EMAIL_USERNAME", "EMAIL_PASSWORD"),
});
