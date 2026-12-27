import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { startMemoryDb } from "../src/db.js";
import { Enrollment, Event } from "../src/models/index.js";
import { createAdmin, DEMO_ADMIN } from "../src/seed.js";

let db, server, base, admin;
let count = 0;

/** A tiny browser: remembers its own session cookie. */
function client() {
  let cookie = "";
  return async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", cookie },
      body: body && JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null, setCookie: set };
  };
}

const details = () => {
  const n = ++count;
  return { name: `Student ${n}`, regNo: `reg${n}`, email: `s${n}@example.com`, phone: "9000000000", gender: "Other", department: "BCA", college: "RVS", year: 2, password: "correct-horse" };
};
const eventData = (extra) => ({ title: "Quiz", description: "Fun", type: "Duo", venue: "Hall", startsAt: new Date(Date.now() + 864e5).toISOString(), artwork: "quiz", capacity: 2, ...extra });

async function newStudent() {
  const call = client();
  const data = details();
  assert.equal((await call("POST", "/auth/register", data)).status, 201);
  return { call, data };
}
const newEvent = async (extra) => (await admin("POST", "/events", eventData(extra))).body;

before(async () => {
  db = await startMemoryDb();
  await createAdmin(DEMO_ADMIN);
  server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://localhost:${server.address().port}/api`;
  admin = client();
  const res = await admin("POST", "/auth/admin/login", { identifier: DEMO_ADMIN.username, password: DEMO_ADMIN.password });
  assert.equal(res.status, 200);
  assert.match(res.setCookie, /HttpOnly/i);
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await db?.stop();
});

test("organiser login checks the password", async () => {
  const res = await client()("POST", "/auth/admin/login", { identifier: DEMO_ADMIN.username, password: "anything" });
  assert.equal(res.status, 401);
});

test("login rejects query objects in place of text", async () => {
  const res = await client()("POST", "/auth/login", { identifier: { $ne: null }, password: { $ne: null } });
  assert.equal(res.status, 400);
});

test("organiser routes are closed to visitors and students", async () => {
  const event = await newEvent();
  const { call } = await newStudent();
  const routes = [
    ["POST", "/events", eventData()],
    ["PUT", `/events/${event._id}`, eventData()],
    ["DELETE", `/events/${event._id}`],
    ["GET", `/events/${event._id}/enrollments`],
    ["DELETE", `/events/${event._id}/enrollments/${event._id}`],
    ["GET", "/messages"],
  ];
  for (const [method, path, body] of routes) {
    assert.equal((await client()(method, path, body)).status, 401, `${method} ${path} as visitor`);
    assert.equal((await call(method, path, body)).status, 403, `${method} ${path} as student`);
  }
  assert.ok(await Event.exists({ _id: event._id }));
});

test("students sign in with email or register number", async () => {
  const { data } = await newStudent();
  for (const identifier of [data.email, data.regNo]) {
    assert.equal((await client()("POST", "/auth/login", { identifier, password: data.password })).status, 200);
  }
  assert.equal((await client()("POST", "/auth/login", { identifier: data.email, password: "wrong" })).status, 401);
  const repeat = await client()("POST", "/auth/register", data);
  assert.equal(repeat.status, 409);
});

test("signing out ends the session", async () => {
  const { call } = await newStudent();
  assert.equal((await call("GET", "/auth/me")).body.user.role, "student");
  await call("POST", "/auth/logout");
  assert.equal((await call("GET", "/auth/me")).body.user, null);
});

test("enrol, refuse a duplicate, then cancel", async () => {
  const event = await newEvent();
  const { call } = await newStudent();
  const pass = await call("POST", `/events/${event._id}/enroll`);
  assert.equal(pass.status, 201);
  assert.match(pass.body.code, /^[2-9A-Z]{8}$/);
  assert.equal((await call("POST", `/events/${event._id}/enroll`)).status, 409);
  assert.equal((await call("GET", "/passes")).body.length, 1);
  assert.equal((await call("GET", `/events/${event._id}`)).body.enrolled, 1);
  assert.equal((await call("DELETE", `/events/${event._id}/enroll`)).status, 204);
  assert.equal((await call("GET", `/events/${event._id}`)).body.enrolled, 0);
});

test("many students racing for the last places never overfill an event", async () => {
  const event = await newEvent({ capacity: 3 });
  const students = await Promise.all(Array.from({ length: 12 }, newStudent));
  const results = await Promise.all(students.map((s) => s.call("POST", `/events/${event._id}/enroll`)));
  assert.equal(results.filter((r) => r.status === 201).length, 3);
  assert.equal(await Enrollment.countDocuments({ event: event._id }), 3);
  assert.equal((await Event.findById(event._id)).enrolled, 3);
});

test("one student double-clicking gets one pass and uses one place", async () => {
  const event = await newEvent({ capacity: 5 });
  const { call } = await newStudent();
  const results = await Promise.all(Array.from({ length: 5 }, () => call("POST", `/events/${event._id}/enroll`)));
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  assert.equal((await Event.findById(event._id)).enrolled, 1);
});

test("events that have started can't be joined", async () => {
  const event = await newEvent({ startsAt: new Date(Date.now() - 1000).toISOString() });
  const { call } = await newStudent();
  assert.equal((await call("POST", `/events/${event._id}/enroll`)).status, 409);
});

test("organisers edit, view enrolments, remove students and delete events", async () => {
  const event = await newEvent();
  const [a, b] = await Promise.all([newStudent(), newStudent()]);
  await a.call("POST", `/events/${event._id}/enroll`);
  await b.call("POST", `/events/${event._id}/enroll`);

  const tooSmall = await admin("PUT", `/events/${event._id}`, eventData({ capacity: 1 }));
  assert.equal(tooSmall.status, 409);
  const renamed = await admin("PUT", `/events/${event._id}`, eventData({ title: "Big Quiz", enrolled: 99 }));
  assert.equal(renamed.body.title, "Big Quiz");
  assert.equal(renamed.body.enrolled, 2);

  const list = await admin("GET", `/events/${event._id}/enrollments`);
  assert.equal(list.body.enrollments.length, 2);
  assert.ok(!JSON.stringify(list.body).includes("passwordHash"));
  await admin("DELETE", `/events/${event._id}/enrollments/${list.body.enrollments[0]._id}`);
  assert.equal((await Event.findById(event._id)).enrolled, 1);

  assert.equal((await admin("DELETE", `/events/${event._id}`)).status, 204);
  assert.equal(await Enrollment.countDocuments({ event: event._id }), 0);
});

test("contact messages reach the organiser", async () => {
  assert.equal((await client()("POST", "/messages", { name: "A", email: "bad", body: "" })).status, 400);
  assert.equal((await client()("POST", "/messages", { name: "Asha", email: "asha@example.com", body: "Parking?" })).status, 201);
  assert.equal((await admin("GET", "/messages")).body[0].body, "Parking?");
});

test("bad ids and unknown routes return 404", async () => {
  assert.equal((await client()("GET", "/events/nope")).status, 404);
  assert.equal((await client()("GET", "/nope")).status, 404);
});
