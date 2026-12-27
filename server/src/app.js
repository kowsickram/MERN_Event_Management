import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { isProduction } from "./config.js";
import { errorHandler, HttpError, readSession, requireRole, validate } from "./middleware/index.js";
import { Enrollment, Message } from "./models/index.js";
import authRoutes from "./routes/auth.js";
import eventRoutes from "./routes/events.js";
import { messageSchema } from "./validation.js";

export function createApp() {
  const app = express();
  if (isProduction) app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: { "img-src": ["'self'", "data:", "https://images.unsplash.com"] },
      },
    }),
  );
  app.use(express.json({ limit: "50kb" }));
  app.use(cookieParser());
  app.use("/api", readSession);

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/auth", authRoutes);
  app.use("/api/events", eventRoutes);

  app.get("/api/passes", requireRole("student"), async (req, res) => {
    const passes = await Enrollment.find({ student: req.user.id }).populate("event");
    res.json(passes.filter((p) => p.event).sort((a, b) => a.event.startsAt - b.event.startsAt));
  });

  const messageLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    message: { message: "Too many messages. Please try again later." },
  });
  app.post("/api/messages", messageLimit, validate(messageSchema), async (req, res) => {
    await Message.create(req.data);
    res.status(201).json({ message: "Sent" });
  });
  app.get("/api/messages", requireRole("admin"), async (_req, res) => {
    res.json(await Message.find().sort({ createdAt: -1 }).limit(200));
  });

  app.use("/api", () => {
    throw new HttpError(404, "Not found");
  });

  // After "npm run build" one server hosts both the site and the API.
  const dist = fileURLToPath(new URL("../../client/dist", import.meta.url));
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get("/{*path}", (_req, res) => res.sendFile("index.html", { root: dist }));
  }

  app.use(errorHandler);
  return app;
}
