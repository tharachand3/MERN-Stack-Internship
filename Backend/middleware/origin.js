import { HttpError } from "./errors.js";

// Another website can send a form to this address. The sign-in cookie does not travel
// with it (see session.js), but the answer could still replace the cookie. Browsers say
// where a request comes from, so changes from other websites are refused here.
export const onlyFromOurPages = (req, res, next) => {
  const reads = req.method === "GET" || req.method === "HEAD";
  const foreign = req.get("Sec-Fetch-Site") === "cross-site";
  next(!reads && foreign ? new HttpError(403, "Please use the website for this") : undefined);
};
