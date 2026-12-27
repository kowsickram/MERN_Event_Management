import mongoose from "mongoose";
import { Admin, Enrollment, Event, Message, Student } from "./models/index.js";

/** Connects and builds the indexes, which duplicate checks depend on. */
export async function connect(url) {
  await mongoose.connect(url);
  await Promise.all([Admin, Enrollment, Event, Message, Student].map((m) => m.init()));
}

/** Starts a throwaway database for development and tests. */
export async function startMemoryDb() {
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const server = await MongoMemoryServer.create();
  await connect(server.getUri());
  return server;
}
