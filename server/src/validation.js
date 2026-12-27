import { z } from "zod";
import { ARTWORK, EVENT_TYPES } from "./models/index.js";

const text = (label, max) =>
  z.string(`${label} is required`).trim().min(1, `${label} is required`).max(max, `${label} is too long`);
const email = z.string("Email is required").trim().toLowerCase().pipe(z.email("Enter a valid email"));
// bcrypt ignores everything after 72 bytes, so longer passwords are refused.
const newPassword = z
  .string("Password is required")
  .min(8, "Use at least 8 characters")
  .refine((v) => Buffer.byteLength(v) <= 72, "Use at most 72 characters");

export const registerSchema = z.object({
  name: text("Name", 80),
  regNo: text("Register number", 30).toUpperCase(),
  email,
  phone: z.string("Phone is required").trim().regex(/^\d{10}$/, "Enter a 10-digit phone number"),
  gender: z.enum(["Male", "Female", "Other"], "Choose an option"),
  department: text("Department", 80),
  college: text("College", 120),
  year: z.coerce.number().int().min(1, "Choose a year").max(5, "Choose a year"),
  password: newPassword,
});

export const loginSchema = z.object({
  identifier: text("This field", 120),
  password: text("Password", 200),
});

export const eventSchema = z.object({
  title: text("Title", 80),
  description: text("Description", 1000),
  type: z.enum(EVENT_TYPES, "Choose a type"),
  venue: text("Venue", 80),
  startsAt: z.coerce.date("Choose a date and time"),
  artwork: z.enum(ARTWORK, "Choose a photo"),
  capacity: z.coerce.number("Enter the number of places").int("Use a whole number").min(1, "At least 1 place").max(5000, "At most 5000 places"),
});

export const messageSchema = z.object({ name: text("Name", 80), email, body: text("Message", 2000) });

export const adminSchema = z.object({ username: text("Username", 40).toLowerCase(), password: newPassword });
