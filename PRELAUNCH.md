# Matthews Design pre-launch review

**Hold production cutover.** The local build is ready for staging. Preserve the current origin until archive routing, provider behavior and production configuration have been verified.

## Decisions before launch

1. **Legacy routing.** The seven archive decisions are implemented and verified locally. Recheck all 15 redirects and the 410 on staging. Confirm how WordPress search and query-based templates should behave.
2. **High priority — contact delivery.** Validate the intended private KV namespace, account route, IP limiting, sending domain, inbox access, storage retention and alert handling. Staging must use controlled test recipients. A successful API response confirms storage and can coexist with failed email notification.
3. **Integrations and privacy.** Confirm TidyCal availability, booking and fallback links, live MailerLite enrollment and confirmation, map and legal embeds, analytics destinations and consent settings on the intended hosts. Check for duplicate tag injection. Review the existing public W-9 and meeting redirect before continuing public distribution.
4. **Host and accessibility.** Verify redirects, compression, headers, HTTPS, cache rules, icons, missing pages and indexing on the actual origin. Run screen reader and device checks on live embeds. Monitor real-user performance and plan rollback as described in [DEPLOYMENT.md](DEPLOYMENT.md).

The release candidate is the working tree, including pre-existing changes. Production remains on WordPress. The baseline on Node 26.5.1 and Astro 7.5.1 generated 39 pages and passed Astro check with zero diagnostics. The initial Chromium run covered all 39 pages at 390 and 1440 CSS pixels with reduced motion and external requests blocked. All routes returned 200 with no document overflow or broken local images. Scheduling pages lacked a top-level heading.

## Acceptance matrix

| Department | Gate | Evidence and status |
| --- | --- | --- |
| Visual | Approved homepage preserved, layouts and motion consistent | Passed on the initial 78 screenshots and six additional widths. Legal gutters and fallback spacing corrected |
| Accessibility | Keyboard, structure, contrast, motion and reflow | Keyboard, contrast and text zoom passed locally. Screen reader and provider checks remain |
| SEO | Inventory parity, valid metadata, crawlable routes | 32 sitemap URLs and 854 internal references verified. All seven archive responses passed locally |
| Architecture | Static generation, type safety and dependency compatibility | Clean build and malformed input checks passed. Five build-time dependency advisories remain |
| Performance | Responsive media, loading, cache and lab measurements | Compression and asset checks passed. Throttled mobile LCP above target on / and /work/ |
| Functional | All routes, links, interactions and safe submission tests | All 39 routes exercised. Native and scripted local submissions passed. Live providers pending |
| Release | Worker, artifact, Apache and production prerequisites | Local headers, configuration protection, 15 redirects, one 410, simulated Worker and intercepted tags passed. Actual host pending |

## Integrated regression

The working tree and isolated clean install both passed Astro check with zero errors, warnings or hints. The clean production build matched the working build byte for byte. The expanded Apache and Worker suite passed all 22 tests. The contact page reached `/thank-you/` in Chromium through Wrangler with local rate limit, KV and email bindings. JavaScript submission returned 200 JSON and native submission returned 303. No booking, subscription, customer notification, deployment or push was made.

Baseline comparisons covered all 39 pages. The only changes in normalized body text, H1s, image alternatives and link destinations were scheduling headings, legal fallback spacing and newsletter fallback text with a contact link. The semantic homepage H1 and approved marketing copy are intact. Each department assigned separate implementation and verification reviewers. The following sections record evidence from each stage. Final integrated results take precedence where the number of links or file sizes changed.

The final sweep covered all 39 routes in Chromium at 390 and 1440 pixels and WebKit at 320 pixels. All returned 200, each contained one H1 and none showed document overflow, broken local pictures or uncaught page exceptions. All 854 internal links and fragments resolved. All 38 JSON-LD blocks parsed and the 32 sitemap entries exactly matched the unique indexable canonicals. Axe reported zero violations across 78 Chromium scans. Manual checks remain necessary for contrast and third-party frames that the scanner could not evaluate.

## Final visual comparison

Independent full-page pixel comparison covered all 78 Chromium pairs at 390 and 1440 CSS pixels, reduced motion, with vendor calls blocked. Inspected paired screenshot crops of the changed areas. Only /newsletter/ on mobile changed page height (+42 px for the fallback). The desktop fallback fit the existing column. Homepage geometry and hero were preserved. Darker stars and form outlines and corrected policy alignment and spacing matched the intended fixes. Isolated raster noise on two desktop work pages (one or two pixels above a 32/255 channel delta) showed no layout change. No unexpected visible regression found. This comparison excludes live vendor content.

## Reproducing the checks

Run `npm ci` in a clean copy, then `npm run check` and `npm run build`. Serve only `dist/`. Use `npm run preview` for browser checks and the scenarios in [QA.md](QA.md). Repeat mobile and desktop checks with motion enabled and reduced. Check focus during the menu exit transition, first click on Pause, keyboard exit from the carousel and 200% text size.

Run `node --test tests/contact.test.mjs` for the isolated Worker. Expected error logs use synthetic IDs. For the origin checks, serve the build on a loopback Apache port with mod_rewrite, mod_headers and AllowOverride FileInfo. Run `APACHE_TEST_PORT=4358 node --test tests/*.test.mjs` with that port. The tests inspect the Location header without visiting third-party destinations. They use the captured redirect rules and fetch same-site targets locally.

The baseline build lacked a root icon. The new `public/favicon.ico` packages the existing 150px PNG without changing its artwork. Apache returned 200 with icon MIME type and ICO bytes. Explicit page icon links remain in place.

## Visual fidelity and design system

1. Preserve the approved homepage and keep content readable within each viewport. Follow [web.dev responsive guidance](https://web.dev/articles/responsive-web-design-basics) and test just above breakpoints as well as small phones.
2. Preserve keyboard states and honor [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion). Use local EntranceReveal, TitleLine, brand.css and patterns.css as the motion specification. No separate project animation guide found.
3. Match shared Aeonik headings, Satoshi copy, Geist Mono labels, burgundy actions, sand and ink panels, 4.444vw side spacing and 1240px capped containers where applicable. Retain full-bleed artwork, embedded UI, and intentionally narrower reading layouts.

**Low, fixed** on /privacy-policy/ and /terms-of-service/. LegalPage.astro used a fixed 60px gutter at 960px against 42.66px for standard containers. Reused site width, body tokens and brand border color. PolicyEmbed.astro produced “pleaseclick” in both HTML fallback messages. Added explicit space. Removed a duplicate heading override and changed fixed 27.2px leading to proportional 1.2 for 40px local headings. Reproduced with a two-line test heading at 960px. Live Termageddon supplied its own 24px type with 40.8px leading, so there is no claim of a confirmed live overlap.

**Review**. Designer checked legal and newsletter routes including live GET embeds at 320/1440. No newsletter changes warranted. Lead reviewed all 78 reduced-motion Chromium full-page baseline captures via contact sheets, 39 routes at 390 and 1440. External services were blocked in this capture set, so map, form and scheduler contents are outside the visual comparison. No document or sampled text overflow across all routes at 320, 375, 561, 901, 1101 and 1366. Work card hover reached scale 1.035 and #982835. Home, About and Capabilities shared photo 3600ms, h2 1600ms and copy 800ms timing, 110ms copy stagger and 15% viewport inset. Mobile menu Enter, Tab, Escape and focus return passed on /, /about/, /work/, /privacy-policy/ and /web-hosting-terms/ with no active animations or pending entrances in reduced motion.

Independent verifier passed nine 200 responses, one H1 each and no overflow or failed local images across both policies and homepage at 390, 960 and 1440. Live policies loaded with 17.33, 42.66 and 100px gutters. Fallback spacing corrected. Homepage HTML identical, minor raster variation without visible layout or content change.

## Accessibility

Priorities follow [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and W3C guidance on [contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [carousels](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) and [disclosure navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/). APG examples and axe best practices inform checks without defining additional WCAG requirements.

1. High priority — operable keyboard navigation, skip target, visible and unobscured focus, Escape and focus return, readable form controls, named landmarks, status and validation feedback, accessible alternatives and headings.
2. Medium priority — autoplay controls, motion reduction, touch targets, review and quote selection, text and non-text contrast, content reflow to 320 CSS pixels.
3. Confirm changes preserve approved layout, imagery, H1 and wording. Check local HTML against the accessibility tree and test interactions beyond static scans. Third-party frames and actual assistive technology remain separate checks.

### Initial findings

Baseline axe-core across 39 × 2 local renders reported no H1 in /book/ and /meet/ and a scrollable region warning on mobile /. Neither alone establishes a WCAG failure. In Chromium, Tab reaches the quotes through native behavior and the second selector advances 390 px. Explicit focus improves cross-engine access. The existing sr-only utility can expose a scheduling heading with the existing section name.

On / at 390 × 844 Chromium, rapid Escape then Tab from Work returns focus to BODY after the exit transition. Keyboard exit from the hero also resumed rotation from SoCal to Gym Snack after 5.4 s without an explicit restart. The five-star SVGs are meaningful rating graphics with no visible equivalent. Gold-on-sand contrast is 1.98 and review gold is 2.35, both below 3. Contact input outlines are 1.62 against the page and white field backgrounds alone are also below 3.

### Corrections and acceptance

| Priority | Scope | Fix and evidence |
| --- | --- | --- |
| Medium | Shared mobile menu, Site.astro | Make closing links inert immediately. At 390 → 1440 → 390, mobile opens and resets, desktop remains available, no-JS links remain visible. |
| Medium | Homepage Carousel.astro | Keyboard entry pauses rotation until requested. Pointer controls preserve the first click. |
| Medium | Homepage Praise and Reviews, brand.css | Meaningful stars measured in Chromium at 3.15 and 3.19 after darkening just the two gold tokens. Adjacent byline text 5.09. |
| Medium | /contact/, contact.astro | Input and textarea outlines now contrast 3.18 against the surrounding panel. |
| Medium | 200% root font stress | Previously 99px horizontal overflow on / and 55px on /newsletter/ at 390. Scoped hero widths to available space, applied emergency word wrapping in brand.css, allowed newsletter phrase to wrap within its line and scaled Disclosure line height proportionally. No normal copy or hierarchy changes. |
| Low | /book/ and /meet/, SchedulingPage.astro | Screen-reader heading labels scheduling section. |
| Low | Homepage Praise.astro | Explicit tab stop on narrow widths, removed when laid out as a grid. |

Lead checks in Chromium confirmed skip to main, one visible project and ArrowRight navigation, reduced-motion static steps without Lottie, review advancement and status, native FAQ Enter and Space, six correctly named required fields in the accessibility tree, first-invalid focus and map title at both widths. All 39 routes passed the 200% root font stress at 320, 390 and 768 with no document overflow. The deliberately clipped scheduler headings were the only local width exceptions. Repeated axe on /, /contact/, /book/, /meet/ and /newsletter/ at 390 and 1440 reported no violations. Some contrast and frame checks remained incomplete. WebKit with default keyboard settings skipped links and buttons on Tab. This is not a VoiceOver test or a claim of formal conformance. Production vendor frames, MailerLite, native screen readers and real-device zoom require separate verification.

Independent verification confirmed Escape then Tab reached Book, the first two pointer clicks toggled pause/play, keyboard exit held the same visible project for over 5.5 s, quote arrows moved 390 px, desktop omitted the quote tab stop and both scheduler headings were present. Baseline comparisons across the five pages at 390 and 1440 showed only expected star and form border changes. Hero geometry and all ten page heights were preserved.

## Search and AI discoverability

1. Preserve published routes, approved wording and intended indexing. Compare the 57 rendered WordPress records and legacy routes with the build.
2. Check [canonical signals](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [crawl controls](https://developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt), [sitemap coverage](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), internal links and metadata.
3. Keep [structured data](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) faithful to the site. Use [page-specific descriptions](https://developers.google.com/search/docs/appearance/snippet) and [Google’s established search practices](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide). No AI-only markup or indexing promises.

- High, fixed locally. Seven indexable WordPress archives originally returned 200 in the inventory and 404 on local Apache. See the verified routing below. The nine Elementor template queries, two missing page ID probes and WordPress search query also have no distinct handler on static hosting. Keep inaccessible pages out of the sitemap.
- Medium, fixed. At 390 and 1440 CSS pixels, Chromium confirmed /work/, /work/page/2/ and /work/page/3/ had identical text, images, 23 project links and no pagination controls after JavaScript. The three previously self-canonical pages now share the /work/ canonical and schema. Removed stale prev/next links in work-seo.json. All routes remain available.
- Medium, fixed. The WebSite JSON-LD in all 37 migrated pages previously advertised WordPress search. Chromium confirmed /?s=design rendered the homepage. Removed that unavailable action from home-seo.json, pages-seo.json and work-seo.json. Preserved the pre-existing approved homepage metadata, visual hero and semantic H1. All 11 FAQ schema answers match the rendered source after whitespace and markup normalization.
- Low, fixed. Added missing descriptions on 22 work entries using verbatim sentences from their corresponding case studies. Retained the existing Bird description. Left missing optional descriptions on booking, policy, meeting and confirmation pages unchanged to avoid new marketing or legal wording. Preserved migration differences in generator tags and legacy tile metadata.
- Low, fixed. The local robots and sitemap paths both returned 404. Added public/robots.txt and src/pages/sitemap.xml.ts. Excluded /newsletter/, /meet/, /success/, /thank-you/, /newsletter/thank-you/ and both duplicate archives. Validate actual host headers, sitemap submission and indexing with Search Console after authorized deployment.

Lead retest passed on Apache with HTTP 200 text/plain robots and application/xml sitemap. The sitemap parses to 32 unique locations. All 29 unique absolute legacy upload paths found in built HTML exist locally. All work archive canonicals now resolve to /work/ in Chromium at 390 and 1440. All 32 legacy indexable canonical pages are reachable from homepage links. Both newsletter routes emit `noindex, follow` and are absent from the sitemap. Direct links remain usable and robots.txt allows crawlers to read the directive. Astro generated 39 pages and checked 51 files with no errors, warnings or hints.

Independent verifier passed 39 title and H1 checks, 37 exact legacy title matches, 853 internal links and fragments before the newsletter fallback was added, 38 JSON-LD parses, all 22 new verbatim project descriptions and the preserved Bird description. Sitemap, canonical and noindex sets and both discovery endpoints passed. This verifies local output only. No claim of rich result eligibility, rankings or indexing.

### Approved archive routing

Implemented in `public/.htaccess`. Local Apache returned the expected status and exact Location for each redirect. The 410 had no Location. The new rules accept either case and an optional trailing slash. They cover query variants and discard the query on redirect. Unrelated paths and unlisted page numbers still return 404. The original nine redirects retain their query behavior. All first-party destinations returned 200 locally. The external Zoom target was checked by Location only.

The homepage Reviews section now has `id="testimonials"`. In Chromium and WebKit at 390 and 1440 CSS pixels, opening the returned fragment against the local build positioned the heading below the sticky navigation.

| Legacy path | Verified response | Reason |
| --- | --- | --- |
| `/category/uncategorized/` | 410 Gone | The inventory contains no published blog posts or equivalent collection. |
| `/testimonial-tags/featured/` | 301 to `/#testimonials` | Lands on “What our clients say”. |
| `/work-category/branding/` | 301 to `/work/` | The portfolio includes branding projects. |
| `/work-category/website/` | 301 to `/work/` | The portfolio includes website projects. |
| `/work-category/website/page/2/` | 301 to `/work/` | The single archive contains all 23 projects. |
| `/work-tags/featured/` | 301 to `/work/` | The portfolio is the closest collection for featured work. |
| `/work-tags/featured/page/2/` | 301 to `/work/` | Skip the obsolete pagination and go directly to the full collection. |

### Project testimonials

Both assignment lists in `src/data/work.json` and `src/data/testimonials.json` agree across all 23 projects. All 15 assigned testimonials render with the expected byline. The other eight projects intentionally omit the section. There are no outstanding testimonial requests.

| Project | Assigned review | Portrait |
| --- | --- | --- |
| TBL Home Security & Automation | Tyler Storey, local ID 5339 | Supplied WebP, optimized at build time |
| Media Venue | Montayah Pozzi, ID 4683 | Existing local copy of [Media Venue portrait](https://mediavenue.com/wp-content/uploads/2023/03/Montayah.jpg) |
| Automotive Apprenticeship Group | Joe Atkinson, ID 4696 | Existing local copy of [AAG portrait](https://aagamerica.com/wp-content/uploads/2023/10/Joe-1024x1024.jpg) |

Transcribed Tyler’s review from the supplied screenshot. Preserved Montayah’s and Joe’s existing review wording and the homepage selection. Confirmed all three quotes, names and 48px portraits in Chromium and WebKit at 390px and 1440px with external requests blocked. No horizontal overflow.

## Astro architecture

- P0. Require an isolated [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/), [Astro type check](https://docs.astro.build/en/guides/typescript/) and production build from the candidate lockfile. Preserve the static output and installed Astro 7.5.1. Avoid force fixes that [change dependency ranges](https://docs.npmjs.com/cli/v11/commands/npm-audit/).
- P1. Protect [static paths](https://docs.astro.build/en/guides/routing/) and project metadata from silent fallback. Retain local typed components and [scoped client scripts](https://docs.astro.build/en/guides/client-side-scripts/).
- P2. Verify dependency use against imports, remove dead packages, preserve integrations.

Low, fixed. In an isolated build, deleting the SEO record for /work/bird-insulation/ produced a successful build with a homepage canonical. A duplicated project slug dropped a project with a warning. Both now stop generation with a named error from src/pages/work/[slug].astro, verified separately. All 23 current project slugs are unique and have SEO and valid testimonial references where specified. No existing project was assigned an incorrect canonical by this defect.

Low, fixed. No source references Embla. Removed three unused Embla entries and orphan wheel-gestures from package.json and package-lock.json. The native carousel, iframe-resizer and delayed Lottie remain. No new hydration or runtime dependencies. No browser byte savings attributed to removal.

Open. An isolated non-forced npm audit fix made no lockfile changes. css-what 7.0.0 and domutils 3.2.2 are already the latest compatible versions in this tree. The suggested forced Astro downgrade was rejected. Keep SVG inputs trusted and monitor upstream.

Independent verification passed. Isolated npm ci installed 349 packages. Astro check returned zero errors, warnings or hints. The production build emitted 39 pages with all 23 project titles and canonicals correct. Both malformed inputs failed as intended and Embla was absent from source, lockfile and output scripts.

## Performance

1. Preserve visible project priority and layout. Check mobile Largest Contentful Paint (LCP), layout shift and menu responsiveness. [Core Web Vitals](https://web.dev/articles/vitals) require real-user 75th percentiles for LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1. Lab clicks cannot certify INP.
2. Keep critical images discoverable and lower competing [carousel priorities](https://web.dev/articles/fetch-priority). Keep [below-fold images lazy](https://web.dev/articles/browser-level-image-lazy-loading) and retain the existing [font display and preload strategy](https://web.dev/articles/optimize-webfont-loading).
3. Validate [Apache compression](https://httpd.apache.org/docs/2.4/mod/mod_deflate.html) of static text and preserve fingerprinted caches. Avoid extra browser dependencies.

Chromium, 390 × 844, DPR 2, local production output, fresh contexts with external calls blocked. Initial unthrottled checks on /, /work/, /work/socal-autostyle/, /about/, /capabilities/, /book/ and /contact/ showed CLS 0 and no initial Lottie request. WOFF2 used throughout, one Aeonik preload, swap for all declared weights. The large Lottie module remains behind Process visibility. Homepage and work archive initially requested 961,561 and 1,088,858 first-party encoded body bytes respectively, including nearby lazy content.

**Medium, fixed on Apache with mod_filter and mod_deflate.** Static HTML arrived uncompressed even when requesting gzip on the test host. Added a guarded static-file filter in public/.htaccess. The built homepage HTML now transfers 22,153 of 87,055 bytes. Its two stylesheets transfer 15,052 of 78,523 bytes. The separately loaded Lottie module compresses to 46,531 of 167,522 bytes. Checked byte-for-byte decoding of HTML, robots, sitemap and all 40 hashed assets. WebP and WOFF2 remained uncompressed by the server, all hashed assets retained immutable caching and 11 local Apache tests passed. Check actual origin or CDN negotiation before cutover.

**Low, fixed.** The archive's first thumbnail was the LCP image at normal priority. On the homepage, four overlapping inactive slides requested 420,890 bytes even with lazy loading. In Hero.astro and WorkArchive.astro, kept the first hero request high, lowered the inactive requests and prioritized the first archive thumbnail. These are scheduling hints, with no reduction in requested image bytes or change to resolution.

**Residual mobile risk.** Chromium CDP, 1.6 Mbps down, 100 ms latency, 4× CPU slowdown, DPR 2. LCP readings in seconds before and after the changes on compression-enabled Apache were 2.984 → 2.712 on /, 3.120 → 3.432 on /work/ and 2.412 → 1.712 on /work/socal-autostyle/. The homepage LCP candidate changed from grain to project image. Archive repeats were 3.484 and 3.512. In a controlled comparison with the same gzip settings and only the archive priority hint removed, LCP was 3.428 and 3.464. The ranges overlap, so the initial slowdown cannot be attributed to the hint. Byte savings are reliable, speed gains remain uncertain. CLS stayed below 0.025 and sampled menu click event durations were 16–24 ms in these throttled trials. Check real mobile visits and image selection on the final host. At 390 pixels and DPR 2 the existing 768 and 1536 pixel options cause Chromium to pick 1536 for full-width project art.

Independent verification at 390 and 1440 confirmed visible and inactive image priorities, successful Next project interaction and image decoding. Homepage pixels matched post-accessibility captures. Archive heights were unchanged with fewer than 75 differing pixels per screenshot. Security headers, compression and immutable cache behavior passed. Astro check was clean and 39 pages built.

## Functional QA

1. Keep all navigation and booking paths operable, guard against duplicate submissions and recover from server failures. Test success only with local bindings or [intercepted requests](https://playwright.dev/docs/network). Check both HTTP and network failures per [Fetch guidance](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
2. Confirm both scheduling routes leave a usable fallback if the vendor fails, respect [message origin and source](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage), and ensure unavailable policy and newsletter embeds provide a route forward.
3. Exercise mobile and desktop navigation, project controls, disclosure and feedback states in real browsers. Check all built routes for errors and broken destinations.

- Medium, fixed. On /newsletter/ with MailerLite blocked or scripting disabled, the signup area was empty with no support link in main. The newsletter page now shows a contact link for script failure, disabled scripting or a ten-second timeout. Existing signup keys and submission behavior remain intact. The fallback disappears on successful injection, respecting keyboard focus.
- Medium, fixed. At 390px in WebKit, clicking the header toggle left focus on BODY. Escape missed the header listener and left the menu expanded. Site.astro now hears Escape on the document when the toggle is expanded. Retest returned focus to the button and aria-expanded became false.
- Chromium at 1440 and WebKit at 390 passed on all 39 routes with header and footer checks, mobile open and Escape on every route, no page exceptions, project archive → detail → adjacent project → booking, and working policy and calendar fallback links. Local interception confirmed empty forms were blocked and duplicate attempts produced one request each for 422, 429, 503, network loss and success. Errors kept the message and re-enabled sending. Success reached /thank-you/. Synthetic TidyCal frames on /book/ and /meet/ confirmed the wrong source was ignored and expected frame messages hid the fallback and transferred focus. No booking, subscription, actual email delivery or live vendor submission tested.
- Independent retest passed in Chromium and WebKit for menu dismissal, disabled scripting, blocked newsletter, mock success, timeout and late recovery with focus. Both pending newsletter captures retained baseline geometry. Mobile homepage height was unchanged.

## Security and release
Priority gates
- P0. Keep credentials, exports and private customer submissions out of static assets and test logs. No live customer communications. Prevent disclosure of Apache configuration. Require actual origin verification before launch.
- P1. Preserve the nine original redirects, six new redirects, the 410 retirement, the W-9 and 404 status. Ensure contact validation, same-origin checks, an effective rate limiter, private persistence before notification and predictable errors. Preserve existing analytics ID, activation and scope. Review dependency reachability and isolate provider requirements.
- P2. Set low-risk headers on Apache. Test MIME handling, framing and embed compatibility. Review local HTML trust boundaries.

Basis [OWASP validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html), [OWASP response headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html), [Apache headers](https://httpd.apache.org/docs/2.4/mod/mod_headers.html), [Cloudflare rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/), [KV provisioning](https://developers.cloudflare.com/workers/wrangler/configuration/), [Email Sending](https://developers.cloudflare.com/email-service/get-started/send-emails/), [Google tag](https://developers.google.com/tag-platform/gtagjs), [Consent mode](https://developers.google.com/tag-platform/security/guides/consent).

Findings and limits
- Build artifact inventory and common credential-pattern scan found no accidental export, .env, source maps or matching keys. One intended public PDF, the W-9, remains reachable by design. Confirm continued public distribution with the owner. The meeting redirect also exposes its destination to anyone who requests it. Raw HTML in Agency, Comparison, Faq, Reviews, work detail, Section and the contact icon uses trusted local inputs. Site escapes less-than in JSON-LD. Reassess sanitization before introducing editable external data.
- npm audit reported two high and three moderate affected packages from Astro 7.5.1 through SVGO 4.1.0, css-select 6, domutils 3 and css-what 7. No untrusted SVG input or server-side execution in the static deployment. Track upstream, restrict build inputs and avoid a forced downgrade to Astro 5.15.9.
- Production gate. Confirm intended private INQUIRIES namespace (Wrangler can auto-provision), access and retention, route, sending domain and destination, anti-abuse monitoring and failure alerts in staging. IP rate limits are approximate per location. The current Worker is not a replacement for all former CleanTalk bot detection. No live mail, subscriber, booking or analytics events were sent.
- High migration parity risk. The 37 migrated pages lacked the public site's GT-MJMH7FWP Google tag. The pre-existing capture comparison showed direct activation on /book/ and /work/page/2/ and /work/page/3/, with interaction or ten seconds on the remaining 34. Restored that scope through Analytics.astro and Site.astro, gated to the production origin. No tag on either new newsletter route. Six intercepted Chromium tests verified timing, single load and exclusions. No consent defaults or banners were present in the captured HTML. Verify geographic consent settings and Google destinations on the actual origin, including any external tag injection. WordPress plugin-specific content events were not ported.
- Medium. Apache with minimal AllowOverride FileInfo served /.htaccess with status 200. public/.htaccess explicitly forbids it (403), sets nosniff, same-origin framing and strict-origin-when-cross-origin referrer policy under mod_headers, and limits yearlong immutable cache to fingerprinted Astro assets. All 15 redirects, the 410, case/query variants, PDF bytes and genuine 404 passed local Apache tests. Confirm actual host support. Avoid adding restrictive content policies until testing the embeds.
- Medium. /api/contact in workers/contact/index.js now handles limiter or storage failures with generic 503 JSON, no notification and no PII in error messages. Low. Malformed form MIME suffixes and punctuation-only phones previously passed and now fail with 415 and 422. Saved inquiries stay successful on notification failure to prevent duplicate submissions. 13 local binding cases passed.
- Independent verifier confirmed 12 Worker cases, expected storage order, Apache 200/301/403/404 headers, 40 immutable assets and production-only Google tag scope across all 39 pages. Astro check clean and build passed.
