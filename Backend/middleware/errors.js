// An error we expect, with the HTTP status to answer with.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Passes errors from async route functions to the error handler below.
export const route = (work) => async (req, res, next) => {
  try {
    await work(req, res, next);
  } catch (error) {
    next(error);
  }
};

// Turns known database and login errors into a message a person can act on.
const toFriendly = (error) => {
  if (error.name === "ValidationError") {
    return new HttpError(400, Object.values(error.errors).map((item) => item.message).join(". "));
  }
  if (error.name === "CastError") return new HttpError(400, "That is not a valid id");
  if (error.code === 11000) return new HttpError(409, "This email already has an account. Sign in instead.");
  if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
    return new HttpError(401, "Please sign in again");
  }
  return error;
};

export const notFound = (req, res, next) => next(new HttpError(404, `There is nothing at ${req.path}`));

// Express knows this is the error handler because it takes four arguments.
export const sendError = (error, req, res, _next) => {
  const known = toFriendly(error);
  const status = known.status || 500;
  const unexpected = status >= 500 && !(known instanceof HttpError);

  // The full error goes to the server log. The visitor gets a short message.
  if (unexpected) console.error(error);
  res.status(status).json({
    message: unexpected ? "Something went wrong on our side. Please try again." : known.message,
  });
};
