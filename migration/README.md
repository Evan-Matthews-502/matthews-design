# Matthews Design migration inventory

Captured December 12, 2026 from the production WordPress database and public HTML.

- `seo.csv` provides one row per requested URL. Blank metadata cells mean the corresponding tag was absent. For redirected URLs, metadata belongs to the final response.
- `rendered-seo.json` preserves full JSON-LD graphs, microdata, ordered meta tags, canonical and other SEO links, redirect history, final HTTP status and X-Robots-Tag. Coverage includes published pages and work, sitemap entries, Yoast permalinks, linked archive pagination, Elementor template URLs, and sample search and 404 responses. Search terms and arbitrary missing paths are represented by samples.
- `wordpress.json` records Yoast indexables, explicit post overrides, title templates, taxonomy and social settings, published public objects and old slugs, plus Redirection rules, groups and matching defaults. Keep this source inventory outside the public build.
- `../public/.htaccess` implements the nine enabled Redirection rules for Apache with mod_rewrite and AllowOverride FileInfo. The portfolio wildcard covers the legacy /portfolio/ namespace. Exact sources ignore case and trailing slashes and require an empty query string. Confirm equivalent server-side rules if the Astro host uses another web server.
- The public directory contains image assets referenced by rendered metadata and schema, plus the W-9 redirect destination, under their existing upload paths.

The inventory is a baseline for comparing the built Astro pages. The active WordPress site still serves production traffic.
