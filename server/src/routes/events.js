import { randomInt } from "node:crypto";
import { Router } from "express";
import { checkId, HttpError, requireRole, validate } from "../middleware/index.js";
import { Enrollment, Event, Student } from "../models/index.js";
import { eventSchema } from "../validation.js";

const router = Router();
router.param("id", checkId);
router.param("enrollmentId", checkId);
const admin = requireRole("admin");
const student = requireRole("student");

// No 0/O or 1/I, so a code can be read out at the door.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const passCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

const releasePlace = (eventId) =>
  Event.updateOne({ _id: eventId, enrolled: { $gt: 0 } }, { $inc: { enrolled: -1 } });

async function findEvent(id) {
  const event = await Event.findById(id);
  if (!event) throw new HttpError(404, "Event not found");
  return event;
}

router.get("/", async (_req, res) => {
  res.json(await Event.find().sort({ startsAt: 1 }));
});

router.get("/:id", async (req, res) => {
  res.json(await findEvent(req.params.id));
});

router.post("/", admin, validate(eventSchema), async (req, res) => {
  res.status(201).json(await Event.create(req.data));
});

router.put("/:id", admin, validate(eventSchema), async (req, res) => {
  // The capacity check is part of the update, so a student enrolling at the
  // same moment can't leave the event over capacity.
  const event = await Event.findOneAndUpdate(
    { _id: req.params.id, enrolled: { $lte: req.data.capacity } },
    req.data,
    { returnDocument: "after", runValidators: true },
  );
  if (!event) {
    const { enrolled } = await findEvent(req.params.id);
    throw new HttpError(409, "Too few places", { capacity: `${enrolled} students are already enrolled` });
  }
  res.json(event);
});

router.delete("/:id", admin, async (req, res) => {
  await findEvent(req.params.id);
  await Event.deleteOne({ _id: req.params.id });
  await Enrollment.deleteMany({ event: req.params.id });
  res.status(204).end();
});

router.post("/:id/enroll", student, async (req, res) => {
  if (!(await Student.exists({ _id: req.user.id }))) throw new HttpError(401, "Please sign in again");
  const event = await findEvent(req.params.id);
  if (await Enrollment.exists({ event: event.id, student: req.user.id })) {
    throw new HttpError(409, "You already have a pass for this event");
  }
  // Claim a place first. The condition and the increment happen in one step,
  // so two students can never take the last place together.
  const claimed = await Event.findOneAndUpdate(
    { _id: event.id, startsAt: { $gt: new Date() }, $expr: { $lt: ["$enrolled", "$capacity"] } },
    { $inc: { enrolled: 1 } },
  );
  if (!claimed) {
    throw new HttpError(409, event.startsAt <= new Date() ? "This event has already started" : "This event is full");
  }
  try {
    const pass = await Enrollment.create({ event: event.id, student: req.user.id, code: passCode() });
    res.status(201).json(await pass.populate("event"));
  } catch (err) {
    await releasePlace(event.id);
    if (err.code === 11000) throw new HttpError(409, "You already have a pass for this event");
    throw err;
  }
});

router.delete("/:id/enroll", student, async (req, res) => {
  const pass = await Enrollment.findOneAndDelete({ event: req.params.id, student: req.user.id });
  if (!pass) throw new HttpError(404, "You don't have a pass for this event");
  await releasePlace(pass.event);
  res.status(204).end();
});

router.get("/:id/enrollments", admin, async (req, res) => {
  const event = await findEvent(req.params.id);
  const enrollments = await Enrollment.find({ event: event.id }).sort({ createdAt: 1 }).populate("student");
  res.json({ event, enrollments });
});

router.delete("/:id/enrollments/:enrollmentId", admin, async (req, res) => {
  const pass = await Enrollment.findOneAndDelete({ _id: req.params.enrollmentId, event: req.params.id });
  if (!pass) throw new HttpError(404, "Enrolment not found");
  await releasePlace(pass.event);
  res.status(204).end();
});

export default router;
