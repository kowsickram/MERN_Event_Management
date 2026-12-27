import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { isProduction, jwtSecret } from "../config.js";

const COOKIE = "session";
const DAY = 24 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: "lax", secure: isProduction, path: "/" };

export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function startSession(res, id, role) {
  const token = jwt.sign({ role }, jwtSecret, { subject: String(id), expiresIn: "1d" });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: DAY });
}

export const endSession = (res) => res.clearCookie(COOKIE, cookieOptions);

export function readSession(req, _res, next) {
  try {
    const { sub, role } = jwt.verify(req.cookies[COOKIE], jwtSecret, { algorithms: ["HS256"] });
    req.user = { id: sub, role };
  } catch {
    req.user = null;
  }
  next();
}

export const requireRole = (role) => (req, _res, next) => {
  if (!req.user) throw new HttpError(401, "Please sign in first");
  if (req.user.role !== role) throw new HttpError(403, "You don't have access to this");
  next();
};

export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) fields[issue.path[0]] ??= issue.message;
    throw new HttpError(400, "Please check the highlighted fields", fields);
  }
  req.data = result.data;
  next();
};

/** Turns malformed ids into a 404 instead of a database error. */
export const checkId = (_req, _res, next, value) =>
  next(mongoose.isValidObjectId(value) ? undefined : new HttpError(404, "Not found"));

export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, fields: err.fields });
  }
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(err.status).json({ message: "Invalid request" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Please try again." });
}
