import schedule from "./schedule.js";
import contact from "./contact/index.js";

const exact = new Map([
  ["/website-design-portfolio", "/work/"],
  ["/zoom", "https://us02web.zoom.us/j/8124052194?pwd=QU5FU0lWZFloWjVJam14N1RUZGdhUT09"],
  ["/website-design-louisville", "/"],
  ["/website-estimate-louisville-ky", "/contact/"],
  ["/reviews", "/"],
  ["/w9", "/wp-content/uploads/2026/01/W-9_Matthews_Design.pdf"],
  ["/executive-assistant", "/"],
  ["/employment-thank-you", "/"],
]);

async function route(request, env, url) {
  if (url.pathname === "/api/schedule") return schedule(request, env);
  if (url.pathname === "/api/contact") return contact.fetch(request, env);
  const path = url.pathname.toLowerCase().replace(/\/$/, "");
  if (path === "/category/uncategorized") return new Response("Gone", { status: 410 });
  let target = !url.search && exact.get(path);
  if (/^\/portfolio\//i.test(url.pathname) || path === "/work-category/branding" ||
      /^\/(work-category\/website|work-tags\/featured)(\/page\/2)?$/.test(path)) {
    target = "/work/";
  }
  if (path === "/testimonial-tags/featured") target = "/#testimonials";
  if (target) return Response.redirect(new URL(target, "https://matthewsdesign.co"), 301);
  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const result = await route(request, env, url);
    const response = new Response(result.body, result);
    const headers = response.headers;
    if (url.hostname === "staging.matthewsdesign.co") {
      headers.set("X-Robots-Tag", "noindex, nofollow");
      if (env.REVISION) headers.set("X-Staging-Revision", env.REVISION);
    }
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("X-Frame-Options", "SAMEORIGIN");
    if (response.ok && /^\/_astro\/[^/]+\.[\w-]{8,}\.(css|js|webp|svg|woff2)$/.test(url.pathname))
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
    return response;
  },
};
