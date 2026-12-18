# Matthews Design project instructions

This directory contains a static Astro migration of matthewsdesign.co. Start at `src/pages/index.astro` to see which sections actually ship. WordPress remains the production baseline recorded in [the migration inventory](migration/README.md).

Read the guide for each area your change touches.

| Task | Guide |
| --- | --- |
| Pages, layouts, component interfaces, CMS data or scripts | [Development](DEVELOPMENT.md) |
| Section structure, classes, tokens or custom CSS | [Lumos](LUMOS.md) |
| Images, downloads, fonts, favicon or legacy URLs | [Assets](ASSETS.md) |
| Checks, accessibility, SEO parity or security review | [QA](QA.md) |
| Hosting, redirects, cutover or rollback | [Deployment](DEPLOYMENT.md) |

Preserve existing work and migration evidence. Edit source files. Treat `dist/` and `.astro/` as generated output. Keep the source inventory outside the served directory. Match the local component interfaces and installed versions before adapting upstream examples. Keep changes scoped to the request. A documentation task does not authorize site edits, publishing, or a production cutover.
