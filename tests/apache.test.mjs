import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const inventory = JSON.parse(readFileSync(new URL("../migration/wordpress.json", import.meta.url)));
const port = process.env.APACHE_TEST_PORT;
const base = process.env.WORKER_TEST_ORIGIN || port && new URL(`http://127.0.0.1:${Number(port)}`);
const get = path => fetch(new URL(path, base), { redirect: "manual" });

test("origin release checks", { skip: !base && "Set APACHE_TEST_PORT or WORKER_TEST_ORIGIN" }, async t => {
  for (const rule of inventory.redirects.filter(rule => rule.status === "enabled")) {
    await t.test(rule.url, async () => {
      const exact = rule.regex === "0";
      const source = rule.url.replace(/\/$/, "");
      const paths = exact
        ? [source, source + "/", source.toUpperCase() + "/"]
        : ["/portfolio/", "/portfolio/project/", "/PORTFOLIO/one/two/?utm=example"];
      for (const path of paths) {
        const result = await get(path);
        assert.equal(result.status, Number(rule.action_code));
        assert.equal(result.headers.get("location"), rule.action_data);
      }
      if (exact) assert.equal((await get(source + "/?q=example")).status, 404);

      // Check first-party destinations against the local build only.
      const target = new URL(rule.action_data);
      if (target.origin !== "https://matthewsdesign.co") return;
      const result = await get(target.pathname);
      assert.equal(result.status, 200);
      if (source === "/w9") {
        assert.equal(Buffer.from(await result.arrayBuffer()).toString("ascii", 0, 5), "%PDF-");
      }
    });
  }

  const archives = [
    ["/category/uncategorized", null],
    ["/testimonial-tags/featured", "/#testimonials"],
    ["/work-category/branding", "/work/"],
    ["/work-category/website", "/work/"],
    ["/work-category/website/page/2", "/work/"],
    ["/work-tags/featured", "/work/"],
    ["/work-tags/featured/page/2", "/work/"],
  ];
  for (const [source, destination] of archives) {
    await t.test(source, async () => {
      for (const path of [source + "/", source, source.toUpperCase() + "/?utm_source=test"]) {
        const response = await get(path);
        assert.equal(response.status, destination ? 301 : 410, path);
        assert.equal(response.headers.get("location"),
          destination ? "https://matthewsdesign.co" + destination : null, path);
      }
      if (!destination) return;
      const target = await get(destination);
      assert.equal(target.status, 200);
      if (destination === "/#testimonials") {
        const html = await target.text();
        assert.equal(html.match(/id="testimonials"/g)?.length, 1);
        assert.match(html, /<section [^>]*id="testimonials"[^>]*>\s*<h2[^>]*>(?:<span[^>]*>)*What our clients say/);
      }
    });
  }

  await t.test("archive rules leave unrelated paths alone", async () => {
    for (const path of ["/work-tags/featured/page/3/", "/work-category/branding/page/2/",
      "/work-category/other/", "/testimonial-tags/featured-extra/", "/category/uncategorized/child/"]) {
      assert.equal((await get(path)).status, 404, path);
    }
  });

  await t.test("private paths, missing routes and root icon", async () => {
    for (const path of ["/.env", "/.htaccess", "/migration/wordpress.json"]) {
      assert.ok([403, 404].includes((await get(path)).status), path);
    }
    assert.equal((await get("/not-a-real-path/")).status, 404);
    const icon = await get("/favicon.ico");
    assert.equal(icon.status, 200);
    assert.match(icon.headers.get("content-type"), /^image\/(x-icon|vnd.microsoft.icon)/);
    assert.deepEqual([...new Uint8Array(await icon.arrayBuffer()).slice(0, 4)], [0, 0, 1, 0]);
  });
});
