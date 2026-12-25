import type { APIRoute } from "astro";
import pages from "@/data/pages-seo.json";
import work from "@/data/work.json";

export const GET: APIRoute = ({ site }) => {
  const paths = [
    "/",
    ...Object.entries(pages)
      .filter(([, page]) => !page.meta.some(tag =>
        tag.name === "robots" && /\bnoindex\b/i.test(tag.content ?? "")
      ))
      .map(([path]) => path),
    // Both legacy pagination URLs show this same complete archive.
    "/work/",
    ...work.map(project => `/work/${project.slug}/`),
  ];
  const urls = paths.map(path =>
    `  <url><loc>${new URL(path, site).href.replaceAll("&", "&amp;")}</loc></url>`
  );
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
