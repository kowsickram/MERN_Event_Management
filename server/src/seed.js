import { pathToFileURL } from "node:url";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { mongoUrl } from "./config.js";
import { connect } from "./db.js";
import { Admin, Event } from "./models/index.js";
import { adminSchema } from "./validation.js";

// Used only with the temporary in-memory development database.
export const DEMO_ADMIN = { username: "organiser", password: "demo-organiser" };

const inDays = (days, hour, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
};

const sampleEvents = () => [
  { title: "Music Festival", type: "Group", artwork: "music", venue: "Open Air Stage", capacity: 120, startsAt: inDays(12, 18), description: "The opening night of the fest. Bring your band, choir or acoustic set and play a 15-minute slot in front of the whole campus. Drums, amps and mics are provided." },
  { title: "Quiz Game", type: "Duo", artwork: "quiz", venue: "Seminar Hall 2", capacity: 40, startsAt: inDays(13, 10, 30), description: "Pair up for four rounds of science, cinema, sport and campus trivia. The top six pairs go through to a buzzer final." },
  { title: "Never Have I Ever", type: "Group", artwork: "party", venue: "Student Lounge", capacity: 30, startsAt: inDays(13, 14), description: "The party game, with prompts written by your seniors. Come with friends or join a table when you arrive." },
  { title: "Face Painting", type: "Solo", artwork: "paint", venue: "Art Block Courtyard", capacity: 25, startsAt: inDays(14, 11), description: "Ninety minutes, one face and a theme announced on the spot. Skin-safe paints and brushes are provided. Bring your own model." },
  { title: "Beatbox Battle", type: "Solo", artwork: "beatbox", venue: "Mini Auditorium", capacity: 16, startsAt: inDays(14, 16), description: "One-on-one battles, 60 seconds each. No backing tracks: everything the audience hears has to come from your mouth." },
  { title: "Fireless Cooking", type: "Duo", artwork: "food", venue: "Nutrition Lab", capacity: 20, startsAt: inDays(15, 10), description: "Create a starter and a main with no flame, oven or microwave. Judged on taste, plating and how little you waste." },
  { title: "Connexion", type: "Group", artwork: "connexion", venue: "Seminar Hall 1", capacity: 45, startsAt: inDays(15, 14, 30), description: "Pictures appear one by one. Work out the word, film or song that connects them before the other teams do." },
  { title: "Rock Music Night", type: "Group", artwork: "rock", venue: "Open Air Stage", capacity: 80, startsAt: inDays(16, 19), description: "The closing concert. College bands play originals and covers, and the crowd picks the winner." },
];

export async function createAdmin(credentials) {
  const { username, password } = adminSchema.parse(credentials);
  if (await Admin.exists({ username })) return false;
  await Admin.create({ username, passwordHash: await bcrypt.hash(password, 10) });
  return true;
}

export async function addSampleEvents() {
  if (await Event.exists()) return false;
  await Event.insertMany(sampleEvents());
  return true;
}

async function main() {
  if (!mongoUrl) throw new Error("Set MONGO_URL in server/.env first");
  const { ADMIN_USERNAME: username, ADMIN_PASSWORD: password } = process.env;
  if (!username || !password) throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD in server/.env first");
  await connect(mongoUrl);
  console.log((await createAdmin({ username, password })) ? "Organiser account created" : "Organiser account already exists");
  console.log((await addSampleEvents()) ? "Sample events added" : "Events already exist, none added");
  await mongoose.disconnect();
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
