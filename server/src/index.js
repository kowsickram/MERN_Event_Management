import { createApp } from "./app.js";
import { mongoUrl, port } from "./config.js";
import { connect, startMemoryDb } from "./db.js";
import { addSampleEvents, createAdmin, DEMO_ADMIN } from "./seed.js";

if (mongoUrl) {
  await connect(mongoUrl);
  console.log("Connected to MongoDB");
} else {
  await startMemoryDb();
  await createAdmin(DEMO_ADMIN);
  await addSampleEvents();
  console.log("Using a temporary in-memory database with sample data (see server/src/seed.js)");
}

createApp().listen(port, () => console.log(`Server running on http://localhost:${port}`));
