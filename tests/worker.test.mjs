import assert from "node:assert/strict";
import test from "node:test";
import worker from "../workers/index.js";

const env = {
  REVISION: "test-revision",
  ASSETS: { fetch: async request => new Response(null, {
    status: new URL(request.url).pathname === "/" ? 200 : 404,
  }) },
};

test("staging headers cover assets, errors, API and redirects only on staging", async () => {
  for (const host of ["staging.matthewsdesign.co", "matthewsdesign.co", "www.matthewsdesign.co"]) {
    const staging = host === "staging.matthewsdesign.co";
    for (const [path, status] of [["/", 200], ["/missing", 404], ["/api/contact", 405],
      ["/w9", 301], ["/category/uncategorized/", 410]]) {
      const response = await worker.fetch(new Request("https://" + host + path), env);
      assert.equal(response.status, status);
      assert.equal(response.headers.get("X-Robots-Tag"), staging ? "noindex, nofollow" : null);
      assert.equal(response.headers.get("X-Staging-Revision"), staging ? env.REVISION : null);
    }
  }
});

test("staging serves the expected Git revision", {
  skip: !process.env.EXPECTED_STAGING_SHA && "Set EXPECTED_STAGING_SHA after deployment",
}, async () => {
  const response = await fetch("https://staging.matthewsdesign.co/", {
    method: "HEAD", redirect: "manual",
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-staging-revision"), process.env.EXPECTED_STAGING_SHA);
  assert.match(response.headers.get("x-robots-tag") ?? "", /\bnoindex\b/);
});
