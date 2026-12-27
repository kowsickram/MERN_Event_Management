import bcrypt from "bcrypt";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { endSession, HttpError, startSession, validate } from "../middleware/index.js";
import { Admin, Student } from "../models/index.js";
import { loginSchema, registerSchema } from "../validation.js";

const router = Router();

// Only failed attempts count, so normal use is never blocked.
const limitAttempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again in 15 minutes." },
});

// Compared against when no account exists, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("no-such-account", 10);

async function checkPassword(account, password) {
  const matches = await bcrypt.compare(password, account?.passwordHash ?? DUMMY_HASH);
  if (!account || !matches) throw new HttpError(401, "Those details don't match an account");
}

const studentView = ({ id, name, email, regNo }) => ({ id, role: "student", name, email, regNo });
const adminView = ({ id, username }) => ({ id, role: "admin", name: username });

router.post("/register", limitAttempts, validate(registerSchema), async (req, res) => {
  const { password, ...details } = req.data;
  try {
    const student = await Student.create({ ...details, passwordHash: await bcrypt.hash(password, 10) });
    startSession(res, student.id, "student");
    res.status(201).json({ user: studentView(student) });
  } catch (err) {
    if (err.code !== 11000) throw err;
    const field = err.keyPattern?.email ? "email" : "regNo";
    throw new HttpError(409, "You may already have an account", { [field]: "Already registered" });
  }
});

router.post("/login", limitAttempts, validate(loginSchema), async (req, res) => {
  const { identifier, password } = req.data;
  const student = await Student.findOne({
    $or: [{ email: identifier.toLowerCase() }, { regNo: identifier.toUpperCase() }],
  }).select("+passwordHash");
  await checkPassword(student, password);
  startSession(res, student.id, "student");
  res.json({ user: studentView(student) });
});

router.post("/admin/login", limitAttempts, validate(loginSchema), async (req, res) => {
  const { identifier, password } = req.data;
  const admin = await Admin.findOne({ username: identifier.toLowerCase() }).select("+passwordHash");
  await checkPassword(admin, password);
  startSession(res, admin.id, "admin");
  res.json({ user: adminView(admin) });
});

router.post("/logout", (_req, res) => {
  endSession(res);
  res.status(204).end();
});

router.get("/me", async (req, res) => {
  if (!req.user) return res.json({ user: null });
  const isAdmin = req.user.role === "admin";
  const account = await (isAdmin ? Admin : Student).findById(req.user.id);
  if (!account) endSession(res);
  res.json({ user: account && (isAdmin ? adminView(account) : studentView(account)) });
});

export default router;
