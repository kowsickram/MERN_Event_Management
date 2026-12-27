import "dotenv/config";
import { randomBytes } from "node:crypto";

export const isProduction = process.env.NODE_ENV === "production";
// Hosts set PORT. In development it may belong to the site, so the API ignores it.
export const port = Number(isProduction ? process.env.PORT : process.env.API_PORT) || 5000;
export const mongoUrl = process.env.MONGO_URL || "";

if (isProduction && (!mongoUrl || !process.env.JWT_SECRET)) {
  throw new Error("MONGO_URL and JWT_SECRET must be set in production");
}

// In development a random secret is fine: restarting just signs everyone out.
export const jwtSecret = process.env.JWT_SECRET || randomBytes(32).toString("hex");
