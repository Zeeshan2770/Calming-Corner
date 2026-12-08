# SEO management, performance and admin changes

## What was added
**Admin → SEO & optimization** (`/admin/seo`, administrators only; the database enforces it)
- **Health:** automated checks (missing/default/duplicate titles and descriptions, wrongly-noindexed pages, missing canonical base,
  broken internal links and missing image alt text in articles and policy pages, structured-data checks, whether `/sitemap.xml` and
  `/robots.txt` are really being served and when they were last generated). Each finding says if it is *automated*, *set up by hand* or
  *not available*, and links to where it is fixed. No rankings, clicks or traffic are shown, because nothing is connected to provide them.
- **Global settings:** site name, title template, default title and description, canonical base URL, default language and locale,
  Open Graph and X (Twitter) card defaults, sharing image with alt text, site-wide indexing switch, extra robots rules, organization
  structured data (only what you type). Validated, with live search-result and social previews.
- **Page metadata:** every published public page (built-in pages, articles, policy pages, calm tools) with title/description length
  guidance, canonical path, noindex/nofollow, Open Graph overrides, structured-data type, optional Urdu title/description and previews.
  Articles, policy pages and tools already use their own title and summary automatically; overrides are optional.
- **Search engines:** Google and Bing verification tags and step-by-step connection instructions. Nothing is connected automatically and
  no data is sent to either service.

**Admin → Performance** (`/admin/performance`): build report (version, JavaScript sizes, oversized-file warnings, from `build-info.json`),
Core Web Vitals measured in the admin's own browser session (LCP, CLS, approximate INP, FCP, TTFB), network activity of the tab including
repeated database requests, service-worker status, and how to run a real Lighthouse/PageSpeed audit. Every block is labelled with its source.
No Lighthouse score is shown because none is run by the app.

## How SEO output reaches search engines
The app is a single-page app, so two layers are used:
1. **At build time** (`vite-plugins/seo-build.ts`) the build writes `sitemap.xml`, `robots.txt`, `build-info.json`, and a static copy of
   every indexable public page (`/get-help/index.html`, `/learn/<slug>/index.html`, ...) whose `<head>` already holds the title,
   description, canonical, Open Graph/Twitter tags and JSON-LD. This is what link-preview bots and non-JavaScript crawlers read.
   It reads published content with the **public** key, so row-level security decides what can appear.
2. **In the browser** the app updates the same tags on every navigation (`src/features/seo/SeoManager.tsx`), using each article's real
   content, with exactly one JSON-LD block and no duplicate tags. Private routes are always `noindex,nofollow` with no canonical and no structured data.

Private and personal areas are also blocked by `robots.txt` and by an `X-Robots-Tag: noindex` header (`netlify.toml`).
Individual professional profiles are deliberately never indexed.

**Because the sitemap and static pages are generated at build time, changing SEO settings or publishing new content needs a redeploy
(or a scheduled rebuild) to update them.** Browser-side tags update within minutes without one.

## Required steps
1. Apply `supabase/migrations/20261008000015_seo_management.sql` (additive; adds `seo_overrides`, a validation trigger and a default `seo` row in `system_settings`).
2. In the hosting dashboard set the build variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (public values; already needed by the app). Without them the build can only list the built-in pages.
3. Admin → SEO → Global settings: set **Canonical base URL** to the live https address and tick **Allow indexing** only when you are ready to launch. (Optionally set `SEO_SITE_URL` as a build variable to build a sitemap before the database setting exists.)
4. Redeploy. Then open `/sitemap.xml` and `/robots.txt` on the live site and check Admin → SEO → Health.
5. Add the verification tags (Search engines tab), verify in Google Search Console / Bing Webmaster Tools, submit the sitemap.

## Hosting
`netlify.toml` is provided (SPA fallback, cache rules that keep `index.html` and `sw.js` revalidated, long caching for hashed assets,
security headers, noindex headers for private paths). On another host reproduce: SPA fallback that serves real files first; `no-cache` for
`/index.html`, `/sw.js`, `/build-info.json`; `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store` for the private paths listed in `netlify.toml`.

## Performance changes made (each verified)
- The sign-in form (with the zod and react-hook-form libraries) is now loaded only on the sign-in/sign-up pages. Measured from source maps,
  those libraries were about a third of the original main script. Main script: 647 KB → 540 KB raw, 188 KB → 153 KB compressed.
- Per-page static HTML copies are excluded from the service-worker precache; sitemap/robots/build-info are never cached.
- SEO tags use two small cached requests (site settings 30 min, one override row per page 10 min); no extra libraries were added.
Not changed: the Supabase client still ships in the main script (it is needed for the first render), images are few and small, fonts were already self-hosted and subset.

## Admin and UI fixes
Header labels no longer wrap (laptop width) and no longer overflow at 320 px, including Urdu; "Your space" tabs wrap instead of running off screen;
admin navigation is grouped (sidebar / "Sections" menu on phones); dashboard lists items waiting for review; lists have search, status filter,
sort and pagination; the editor has a sticky action bar above the phone bottom bar, an unsaved-changes warning, "Discard changes", and Delete for never-published drafts with confirmation.
Shared Button gained `danger` and `sm`; the dialog scrolls its body so its buttons stay on screen, and its buttons can no longer submit a form they sit inside.

## Checks
| Command | What it covers |
|---|---|
| `npm run typecheck`, `npm test` | types; 114 unit tests (28 for the SEO logic) |
| `npm run test:db` | 138 database checks including RLS and validation of `seo_overrides` and the `seo` setting |
| `npm run test:e2e:seo` | 53 browser checks: access, health, global settings, page editor, public head tags, noindex on private pages, lists, unsaved changes, delete, performance screen, neutral-title privacy option |
| `npm run qa:seo-build` | builds against a local PostgREST-style database stand-in: sitemap contents and exclusions, static page heads, escaping, hostile slugs, fallback when the database is down, indexing-off and no-canonical-base cases (28 checks) |
| `npm run qa:visual`, `qa:admin-rtl`, `qa:a11y-admin` | layout measurements and screenshots at phone/tablet/desktop; admin while the site is in Urdu; axe on the admin screens in light, dark and high-contrast |
| earlier suites | `test:e2e:content|directory|volunteer|wellbeing|support`, `scripts/qa-*.mjs` (set `CHROME=/path/to/chrome` if Chromium is elsewhere) |

## Lighthouse (final build, mobile profile, local server, sandbox network; same method as the earlier report)
| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | Transferred |
|---|---|---|---|---|---|---|---|
| Home (3 runs) | 94 / 90 / 91 | 100 | 96 | 100 | 2.4 s | 0 | 241 KiB (was 262) |
| Get help (2 runs) | 92 / 87 | 100 | 96 | 100 | 2.7–3.4 s | 0 | 245 KiB |
| Calm Center (2 runs) | 90 / 88 | 100 | 96 | 100 | 2.7–2.8 s | 0 | 248 KiB |
Best practices 96 is the single "errors in the console" audit, caused by the sandbox having no route to the (fake) database host. Scores are throttled and from one machine: compare, do not treat as production numbers.

## What this work could not verify
- A real Supabase project (the build plugin and RLS were verified against a PostgREST-style stand-in and a real Postgres engine, not your hosted project).
- Firefox, Safari/WebKit, real phones and screen readers (not installable or available here).
- Google's Rich Results test and any live search-engine behaviour (structured data is checked with our own validator).
- The admin screens are English only by design; they are marked as an English left-to-right area so they stay correct when the site is in Urdu.

## One address for every piece of content

Every published item has its own page, listed in `sitemap.xml`, with its own title, description, canonical link, breadcrumbs and a static copy of the page (head and readable body) so crawlers that do not run JavaScript see real content.

| Content | Address | Where the address comes from |
|---|---|---|
| Article | `/learn/<slug>` | `articles.slug` |
| Article topic | `/learn/topic/<topic>` | `article_categories.slug` (only topics with published articles) |
| Resource | `/resources/<words-from-title>` | derived from the title (see below) |
| Resource topic | `/resources/topic/<topic>` | `resource_categories.slug` (only topics with published resources) |
| Question | `/faq/<words-from-question>` | derived from the question |
| Help numbers by country | `/get-help/<country>` e.g. `/get-help/pakistan` | countries in `src/config/site.ts` with at least one published number |
| Calm tool | `/calm/<kind>/<slug>` | exercise tables |
| Policy | `/p/<slug>` | `cms_pages.slug` |

* The list of addresses lives in one file, `src/features/seo/pages.ts`. The sitemap, the static pages, the admin SEO screens and the app's own links all use it, so they cannot disagree.
* Resources and FAQs have no slug column. Their address is made from the title/question. If two rows would get the same address, both get a short id suffix (`-a1b2c3`). **Renaming a resource or question changes its address**, so rename sparingly once it is indexed.
* Drafts and in-review rows never get an address (public key + row-level security + explicit `status = 'published'`).
* Phone numbers are deliberately **not** copied into the static copy of country pages: numbers can change, and a saved copy could go stale. The live page always loads the current verified list.
* Professional profiles (`/professional-help/p/…`, `/o/…`) stay `noindex` on purpose (privacy of individual practitioners).
* A new topic, resource or question appears in the sitemap on the next build. On Netlify, add a build hook and call it when content is published, or rebuild on a schedule.
* Pages with very little text (a resource with no description) are thin. Adding a real description to each resource and FAQ is the single best way to help those pages rank.

Tests: `npm test` (addresses, slugs, static HTML), `node scripts/qa-seo-build.mjs` (full build against a fake database), `npm run test:e2e:pages` (the new pages in a browser, with accessibility and mobile checks).
