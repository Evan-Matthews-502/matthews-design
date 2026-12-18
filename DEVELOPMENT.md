# Developing the Astro migration

Astro 7.5.1 renders the homepage statically. TypeScript extends Astro’s strict configuration and `@/*` resolves under `src/`. Run `npm run dev` for local development. Use the lockfile and the checks in [QA](QA.md).

## Routes and templates

Keep route composition in `src/pages/`. The homepage passes seven sections as children of `src/layouts/Site.astro`. The layout owns the document, head, skip link, header, main and footer. Sections own their content structure and interactions. When adding another page, supply its own metadata to the layout. Today the layout imports `home-seo.json` directly, so reusing it unchanged would copy the homepage title, canonical and schema.

For a repeated content type such as work entries, define a shared detail template when the second instance needs the same structure. A static route such as `src/pages/work/[slug].astro` can use `getStaticPaths()` to map published entries to stable slugs and pass entry data to that template. Confirm collisions, old URLs and missing entries before exposing routes. [Astro routing](https://docs.astro.build/en/guides/routing/)

## Component interfaces

Use a typed `Props` interface for values the component interprets. For example, `Carousel.astro` uses label, interval and count to configure behavior and controls. Its default slot holds slide markup. Keep count in sync with the rendered slides. Use a named slot for a distinct optional region. In `Process.astro`, the background is a direct child with `slot="background"`, while headings and articles occupy the default slot of `Section`. Use a named Fragment when several siblings fill one slot without an extra DOM wrapper. Prefer a simple slot outlet when presence checks and rendered HTML are unnecessary. [Astro components](https://docs.astro.build/en/basics/astro-components/)

Use native HTML and CSS for static content. Add a focused browser script for behavior such as carousel controls. Keep expensive optional code off the initial path, as Process does with its intersection-triggered Lottie import.

## CMS and migration data

The rendering path uses local JSON in `src/data/`. WordPress exports under `migration/` document the source site. No live CMS connector is configured. For current homepage changes, trace the field from the rendering component to the appropriate JSON file or inline copy. Preserve the captured inventory for comparison.

For a future CMS integration, map published entries at build time into typed fields for slug, title, body, media, alt text and SEO. Validate required fields and unique slugs at ingestion, omit drafts, and surface missing data in the build. Use a collection schema when multiple entries share a contract. Keep CMS credentials in the build environment. Render plain text through Astro expressions and sanitize allowed rich text before it reaches a raw HTML sink. [Astro content collections](https://docs.astro.build/en/guides/content-collections/)
