# Static hosting and migration cutover

`astro.config.mjs` sets the production site URL to `https://matthewsdesign.co`. The project has no adapter or deploy script. Astro builds the published WordPress pages, the work archive and its two pagination URLs, and all 23 project detail pages. The site navigation uses local routes.

The contact form posts to the same-origin Cloudflare Worker at `/api/contact`. Its configuration is in `workers/contact/wrangler.jsonc`. The Worker validates all six fields, rate-limits submissions, saves inquiries in the private INQUIRIES KV binding, and sends a notification through the EMAIL binding. If notification fails, the Worker logs the saved inquiry ID. Before an authorized release, bind the production namespace, enable Email Sending for matthewsdesign.co, and verify mail delivery on staging. For a local preview with simulated storage and email, run `npm run preview:contact`. The booking and meeting pages use TidyCal, and the Privacy Policy and Terms of Service use Termageddon’s live embeds.

## Prepare an authorized release

1. In a clean build directory use the committed-equivalent source snapshot and matching `package-lock.json`. The installed Astro package requires Node >=22.23.4 and npm >=9.6.5. Run `npm ci`, `npm run check` and `npm run build`.
2. Stage only the contents of `dist/`, including hidden `.htaccess`, `_astro/` and `wp-content/`. Preview locally with `npm run preview`, then test on the actual host type. A local Astro preview does not exercise Apache rewrite rules. [Astro deployment](https://docs.astro.build/en/guides/deploy/)
3. On Apache confirm mod_rewrite and AllowOverride FileInfo. For another host, translate all nine rules from `public/.htaccess` into its redirect configuration. Preserve order, permanent status, destination, case handling, optional slash and query behavior. Exact sources require an empty query. The portfolio wildcard discards the query string.
4. Run [QA](QA.md) on staging. Confirm a real 404 on unknown paths and continued service for all unmigrated URLs. Review indexing controls on staging and their intended production values.
5. Before an authorized cutover, record the previous origin or release and its redirect configuration. Switch traffic only with a tested route plan. Recheck homepage, representative legacy routes, downloads and headers from the public origin. If routing, assets or metadata regress, restore the previous origin or release and verify the same requests again.

Give fingerprinted build assets long cache lifetimes. Keep HTML, redirects and stable files such as the favicon refreshable. Check HTTPS and host security headers against the map embed, JSON-LD and required scripts before enforcing changes.
