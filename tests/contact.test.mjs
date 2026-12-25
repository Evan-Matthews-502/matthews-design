import assert from "node:assert/strict";
import test from "node:test";
import worker from "../workers/contact/index.js";

const origin = "https://preview.invalid";
const valid = {
  first: "Example", last: "Tester", email: "test@example.invalid",
  phone: "+1 (555) 555-0100", subject: "Example", message: "First line\nSecond line",
};

async function submit(fields = {}, options = {}) {
  const request = new Request(origin + "/api/contact", {
    method: "POST",
    headers: {
      Origin: options.origin ?? origin,
      Accept: options.native ? "text/html" : "application/json",
      "Content-Type": options.type ?? "application/x-www-form-urlencoded;charset=UTF-8",
    },
    body: new URLSearchParams({ ...valid, ...fields }),
  });
  const calls = [];
  function record(step) {
    calls.push(step);
    if (options.fail === step) throw new Error("simulated outage");
  }
  const response = await worker.fetch(request, {
    CONTACT_FROM: "sender@example.invalid",
    SUBMISSIONS: { async limit() { record("limit"); return { success: !options.block }; } },
    INQUIRIES: { async put() { record("save"); } },
    EMAIL: { async send() { record("email"); } },
  });
  if (response.status !== 303) assert.equal(response.headers.get("cache-control"), "no-store");
  return { response, calls };
}

test("reject malformed submissions before storage or notification", async () => {
  for (const [fields, options, status] of [
    [{}, { origin: "https://other.invalid" }, 403],
    [{}, { type: "application/x-www-form-urlencoded-invalid" }, 415],
    [{ phone: "---" }, {}, 422],
    [{ email: "invalid" }, {}, 422],
    [{ subject: "Hello\r\nBcc: x" }, {}, 422],
    [{ message: "a".repeat(8001) }, {}, 422],
    [{ message: "a".repeat(100001) }, {}, 413],
    ...Object.keys(valid).map(key => [{ [key]: " " }, {}, 422]),
  ]) {
    const { response, calls } = await submit(fields, options);
    assert.equal(response.status, status);
    assert.deepEqual(calls, []);
  }
});

test("throttling and service failures stop before email", async () => {
  for (const [options, status, expected] of [
    [{ block: true }, 429, ["limit"]],
    [{ fail: "limit" }, 503, ["limit"]],
    [{ fail: "save" }, 503, ["limit", "save"]],
  ]) {
    const { response, calls } = await submit({}, options);
    assert.equal(response.status, status);
    assert.deepEqual(calls, expected);
    assert.doesNotMatch(await response.text(), /simulated outage/);
  }
});

test("save before notification and acknowledge a saved inquiry even if mail fails", async () => {
  for (const options of [{}, { fail: "email" }, { native: true }]) {
    const { response, calls } = await submit({}, options);
    assert.deepEqual(calls, ["limit", "save", "email"]);
    if (options.native) {
      assert.equal(response.status, 303);
      assert.equal(response.headers.get("location"), origin + "/thank-you/");
    } else {
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { success: true });
    }
  }
});
