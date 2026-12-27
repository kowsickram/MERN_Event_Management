import mongoose from "mongoose";

const { Schema, model } = mongoose;
const options = { timestamps: true };

export const EVENT_TYPES = ["Solo", "Duo", "Group"];
export const ARTWORK = ["music", "quiz", "party", "rock", "paint", "beatbox", "food", "connexion"];

export const Admin = model(
  "Admin",
  new Schema(
    {
      username: { type: String, required: true, unique: true, lowercase: true, trim: true },
      passwordHash: { type: String, required: true, select: false },
    },
    options,
  ),
);

export const Student = model(
  "Student",
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      regNo: { type: String, required: true, unique: true, uppercase: true, trim: true },
      email: { type: String, required: true, unique: true, lowercase: true, trim: true },
      phone: { type: String, required: true },
      gender: { type: String, enum: ["Male", "Female", "Other"], required: true },
      department: { type: String, required: true },
      college: { type: String, required: true, trim: true },
      year: { type: Number, required: true },
      passwordHash: { type: String, required: true, select: false },
    },
    options,
  ),
);

export const Event = model(
  "Event",
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      description: { type: String, required: true, trim: true },
      type: { type: String, enum: EVENT_TYPES, required: true },
      venue: { type: String, required: true, trim: true },
      startsAt: { type: Date, required: true, index: true },
      artwork: { type: String, enum: ARTWORK, default: "music" },
      capacity: { type: Number, required: true, min: 1 },
      // Kept on the event so a place can be claimed in one atomic update.
      enrolled: { type: Number, default: 0, min: 0 },
    },
    options,
  ),
);

const enrollmentSchema = new Schema(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    student: { type: Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    code: { type: String, required: true, unique: true },
  },
  options,
);
enrollmentSchema.index({ event: 1, student: 1 }, { unique: true });
export const Enrollment = model("Enrollment", enrollmentSchema);

export const Message = model(
  "Message",
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      body: { type: String, required: true, trim: true },
    },
    options,
  ),
);
