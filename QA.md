# Verification checklist

## Local code and build checks

Run `npm run check` for Astro and TypeScript diagnostics, then `npm run build` for static generation. Serve the result with `npm run preview`. Run `node --test tests/contact.test.mjs` with simulated bindings. For the additional Apache tests, follow the [pre-launch instructions](PRELAUNCH.md). For a documentation-only change, check referenced paths, commands and links against source. For behavior changes, record the affected URLs, checks run and any failures.

## Accessibility and behavior

- Tab from the skip link into main content. At mobile width, open the menu by keyboard, check the expanded state, press Escape and confirm focus returns to the toggle.
- Navigate carousel controls without a pointer. Verify their accessible names, active slide indication, pause/resume and reduced-motion behavior. Test Process with reduced motion and confirm its text remains useful without animation.
- Open FAQ disclosures with the keyboard. Check heading order, landmarks, visible focus, descriptive image alternatives, theme contrast and the map’s accessible title.
- Test narrow and wide layouts, text zoom and a slow connection. Look for clipped content, horizontal overflow, layout shifts, failed media and console errors. An automated accessibility scan can supplement these manual checks.

## SEO and redirects

Compare the built HTML with the matching URL in `migration/rendered-seo.json` and `migration/seo.csv`. Verify title, description, canonical, robots directives, social tags, icon links and valid JSON-LD. Compare intentional differences explicitly. Confirm social images resolve on the intended origin. For additional pages, check for accidentally repeated homepage metadata. Review sitemap coverage and robots behavior before cutover.

On the target server, inspect the first response as well as the final destination. Exercise the nine original redirects and the [six new redirects and one 410](PRELAUNCH.md#approved-archive-routing). Confirm the testimonials fragment lands below the sticky header. Include `/w9/` through to the PDF, a case variant of an exact source, an exact source with a query, and a nested portfolio URL with a query. Compare with [the inventory](migration/README.md). Check an unknown URL and distinguish links served by Astro from links still served by WordPress.

## Security and artifact review

Inspect raw HTML boundaries in Agency, Comparison and Faq. If editable content will reach them, sanitize rich text with an allowlist of elements, attributes and URL schemes at ingestion. Prefer escaped expressions for simple strings. The Section slot helper strips comments and whitespace only. Preserve the layout’s escaping of less-than characters in serialized JSON-LD.

Inspect the final artifact for unintended exports, environment files, credentials and private downloads. Files in public are accessible by URL. Check that `migration/wordpress.json` stays outside the artifact. Verify host response headers and redirect behavior on staging, and test root favicon delivery as described in [Assets](ASSETS.md).
