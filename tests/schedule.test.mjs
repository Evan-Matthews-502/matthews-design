import assert from "node:assert/strict";
import test from "node:test";
import worker from "../workers/index.js";

const origin = "https://staging.matthewsdesign.co";
const start = new Date(Date.now() + 86400000).toISOString();
const details = { start, timezone: "America/New_York", name: "Example", email: "test@example.org",
  answers: [{ id: 42, value: "Phone" }] };
const env = { TIDYCAL_TOKEN: "mo\nck", SUBMISSIONS: { limit: async () => ({ success: true }) } };

function send(type, data, bindings = env, source = origin) {
  const body = JSON.stringify(data);
  const options = data ? { method: "POST", body, headers: {
    Origin: source, "Content-Type": "application/json", "Content-Length": String(Buffer.byteLength(body)),
  } } : {};
  return worker.fetch(new Request(origin + "/api/schedule" + type, options), bindings);
}

function provider(t, status = 201, approval = true) {
  const posts = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(init.redirect, "manual");
    assert.equal(init.headers.Authorization, "Bearer mock");
    if (url.endsWith("/booking-types")) return Response.json({ data: [
      { id: 472180, url_slug: "meet", duration_minutes: 30, price: "0.00", approval_required: approval },
    ] });
    assert.match(url, /^https:\/\/tidycal\.com\/api\/booking-types\/472180\//);
    if (url.includes("/timeslots?")) return Response.json({ data: [
      { starts_at: start, available_bookings: 1 }, { starts_at: start, available_bookings: 0 },
    ] });
    if (url.endsWith("/questions")) return Response.json({ data: [
      { id: 42, question: "Where?", question_type: "radio", required: true, question_answers: ["Phone", "Zoom"] },
    ] });
    assert.ok(url.endsWith("/bookings"));
    posts.push(JSON.parse(init.body));
    return Response.json({ data: { id: 1, private: "hidden" } }, { status });
  });
  return posts;
}

test("website discussion returns only available starts and public question fields", async t => {
  const posts = provider(t);
  const result = await send("");
  assert.equal(result.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await result.json(), { starts: [start], questions: [
    { id: 42, label: "Where?", type: "radio", required: true, options: ["Phone", "Zoom"] },
  ] });
  assert.equal(posts.length, 0);
});

test("invalid, cross-site and limited requests stop before calling TidyCal", async t => {
  const mock = t.mock.method(globalThis, "fetch", () => assert.fail());
  assert.equal((await send("?type=15")).status, 400);
  assert.equal((await send("", null, {})).status, 503);
  assert.equal((await send("", details, env, "https://example.org")).status, 403);
  assert.equal((await send("", { ...details, timezone: "not-a-zone" })).status, 422);
  assert.equal((await send("", null, { ...env, SUBMISSIONS: { limit: async () => ({ success: false }) } })).status, 429);
  assert.equal(mock.mock.callCount(), 0);
});

test("rechecks time and answers and never forwards overrides or private response fields", async t => {
  const posts = provider(t);
  assert.equal((await send("", { ...details, start: new Date(Date.now()+3600000).toISOString() })).status, 409);
  assert.equal((await send("", { ...details, answers: [] })).status, 422);
  assert.equal((await send("", { ...details, answers: [{ id: 42, value: "Unknown" }] })).status, 422);
  const result = await send("", { ...details, allow_conflict: true, allow_outside_hours: true });
  assert.equal(result.status, 201);
  assert.deepEqual(await result.json(), { requested: true });
  assert.deepEqual(posts, [{ name: details.name, email: details.email, timezone: details.timezone,
    starts_at: start, booking_questions: [{ booking_type_question_id: 42, answer: "Phone" }] }]);
});

test("provider conflict never confirms or retries a booking", async t => {
  const posts = provider(t, 409);
  assert.equal((await send("", details)).status, 409);
  assert.equal(posts.length, 1);
});

test("approval is mandatory even if a host changes the TidyCal settings", async t => {
  const posts = provider(t, 201, false);
  assert.equal((await send("", details)).status, 503);
  assert.equal(posts.length, 0);
});
