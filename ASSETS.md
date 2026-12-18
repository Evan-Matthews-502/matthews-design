# Asset placement and stable URLs

| Requirement | Where it belongs | How to use it |
| --- | --- | --- |
| New page photography or component art | `src/assets/` when first needed | Import the file. Use Image or Picture from `astro:assets` for responsive raster output. Set meaningful alt text or an empty alt for decoration. |
| Legacy WordPress media, fonts and motion JSON | Existing `public/wp-content/uploads/` paths | Reference the served URL starting with `/wp-content/`. Preserve spelling, case and directory structure used by CSS, JSON, external links and redirects. |
| Public download, verification file or manifest | `public/` at its required URL | Link directly. A file such as `public/downloads/guide.pdf` is served at `/downloads/guide.pdf`. |
| Source exports and credentials | Outside `public/` | Keep migration evidence in `migration/` and credentials outside source control and build output. |

Astro processes imports under src. Files in public are copied as supplied. Size public images before publishing, reserve layout space with dimensions, and lazy-load below-the-fold media. Keep a prominent hero image available during initial load. Preserve existing share-image URLs when introducing an optimized on-page copy. [Astro project structure](https://docs.astro.build/en/basics/project-structure/) · [Astro images](https://docs.astro.build/en/guides/images/)

## Favicon for direct media visits

The homepage head uses icon links from `src/data/home-seo.json` pointing to production PNGs. A visitor opening a PDF or image directly never receives that head. For root fallback support, place a genuine ICO file at **`public/favicon.ico`**, served at **`/favicon.ico`**. That file is currently absent. Keep explicit HTML icon links for normal pages. A root SVG, touch icon or manifest can supplement the ICO.

On the target origin, request `/favicon.ico` directly and verify a 200 response with icon bytes and an appropriate image content type. Open a legacy image and the PDF in fresh tabs. Root discovery and tab display depend on the browser and its media viewer. A root icon enables discovery without guaranteeing display.
