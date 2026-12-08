# Calming Corner frontend transformation: final quality report

Date of testing: 12–29 Oct 2026 (sandbox clock). All figures below come from runs in the working copy; nothing is estimated.
Status labels: **Verified** (tested, evidence below) · **Implemented, not fully verified** · **Blocked** · **Not implemented**.

## 1. Executive summary

All ten phases are implemented in your existing React / Vite / Tailwind / Supabase codebase. No database, migration, row-level-security or authentication code was changed.

- **Experience:** a calmer dark / light / system design, a rebuilt Home page, a full-screen breathing session, a clearer Get Help page, a "Leave quickly" button, mobile bottom navigation, English and right-to-left Urdu, an installable app that works offline for the calm tools, and improvements to articles, search, the journal and error screens.
- **Safety:** "Get help now" is visible and not covered on all 20 routes tested at 320 px and 1280 px wide. Emergency links match the stored data. Pause, Resume, Stop and "I need help" work during an exercise. Reduced motion genuinely keeps the orb still.
- **Quality:** typecheck passes; 86 of 86 unit tests pass; 150 automated accessibility runs found zero violations; all 69 measured colour pairs meet their targets; no page scrolls sideways on any size tested; every interactive control is at least 44 px.
- **Performance:** Lighthouse performance on Home is 90–95 (original 79 on a cold first run, then 96–97). Accessibility 100, best practices 100, layout shift 0 in every run. Main script grew from 603 KB to 647 KB.
- **Biggest caveats:** the Urdu text is machine-drafted and unreviewed; I could not test real phones, Safari, Firefox or screen readers; some new wording needs your approval (section 13).

## 2. What was done in each phase

| Phase | Status | Summary |
|---|---|---|
| 0 Audit and baseline | **Verified** | Baseline recorded before any change (section 5). |
| 1 Design system | **Verified** | Tokens, dark/light/system themes, high contrast kept, Inter font, rebuilt Button/Card/Alert/Badge/forms, skeleton loaders, preferences with defensive parsing, no theme flash. |
| 2 Home | **Verified** | Sentence-case buttons, one dominant action, feelings shortcuts (open the existing feeling page; nothing saved), quick cards, emergency band, trust section. |
| 3 Calm Center | **Verified** | Full-screen session in a native modal dialog, circle / wave / lotus orb, settings panel, optional sound and vibration (off by default), optional check-in (not saved), step guide, 2-minute reset, filters. |
| 4 Get Help | **Verified** | Grouped numbers, call / text / copy / website actions, filters, country suggestion from device settings only, saved-copy fallback. |
| 5 Privacy | **Verified** | Leave quickly (header and inside sessions), optional Esc-twice, blur-when-away, plain tab title, one-time explanation. |
| 6 Navigation | **Verified** | "More" menu, accessible mobile menu, phone bottom bar, three-column footer, new `/p` pages showing your published policies. |
| 7 Urdu / RTL | **Implemented, not fully verified** | Machine-drafted Urdu; layout and flows verified, wording not reviewed by a human. |
| 8 Offline / PWA / speed | **Verified** (Chrome-based browsers only) | Installable, offline calm tools, update prompt, privacy of the cache checked. |
| 9 Remaining pages | **Verified** | 404 and crash screens, reading time, search highlight, mood summary, journal comfort and guard, sign-in offline note. |
| 10 Quality | **Verified** | This report, plus audit scripts you can rerun. |

## 3. Files changed

About 80 files. New folders: `src/i18n`, `src/features/help`, `src/features/privacy`, `src/features/pwa`, `src/features/pages`, `src/features/content`, `public/icons`. Rewritten: Home, Get Help, the layout, the shared UI components, the breathing player, session and orb. Also changed: `vite.config.ts`, `index.html`, `tailwind.config.js`, `package.json`. Full list: the zip.

## 4. New dependencies (all on your approved list)

| Package | Why | Size effect |
|---|---|---|
| `lucide-react` | icons instead of text characters | tree-shaken |
| `@fontsource-variable/inter` | self-hosted font, no CDN | about 47 KB Latin file |
| `@fontsource/noto-naskh-arabic` | Urdu font, loaded only when Urdu is chosen | 53 KB + 57 KB on demand |
| `vite-plugin-pwa` (dev) | installable app and offline shell | worker precaches about 1.2 MB, after page load |

## 5. Tests executed and exact outcomes

**Baseline on your original code (start):** typecheck pass; 58 of 58 unit tests; build OK; calm suite 40 passed / 7 failed (4 are the sandbox having no internet; 3 were real: "get help now" links under 40 px); content 101 / 0; support 83 passed / 2 failed ("assigned and in triage", a websocket error from being offline); wellbeing 117 / 0. Directory and volunteer suites were not run on the original.

**Final build:**

| Check | Result |
|---|---|
| Typecheck | pass (exit 0) |
| Unit tests | **86 of 86 pass** (16 files) |
| Production build | pass |
| Calm suite | 43 passed, 4 failed (all 4 are "no console errors" caused by the sandbox having no internet, same as the original) |
| Content suite | 101 / 0 |
| Support suite | 84 passed, 1 failed in 2 runs (websocket to the unreachable fake host); 83 / 2 in one run (one extra intermittent failure) |
| Directory suite | 82 / 0 |
| Volunteer suite | 61 / 0 (never run before; no baseline) |
| Wellbeing suite | 117 / 0 (2 runs after fix) |
| Accessibility matrix | 150 runs, 0 violations (section 8) |
| Responsive matrix | 49 combinations, clean (section 10) |
| Safety regression | 29 checks pass, 0 fail (27 in the safety script, 2 in the reduced-motion script; section 11) |

## 6. Existing failures versus failures I introduced

**Existing in the original code and now fixed:**
1. `stats.test.ts` failed whenever the real date moved away from 9 Oct 2026. The cause was a small real bug: `summarize` took a `today` argument but computed the start of the window from the real clock. Fixed in `utils/date.ts` and `stats.ts`.
2. Three tests (`directory` "type filter", `content` "type filter", `wellbeing` "entry saved and listed") read the page before React finished re-rendering. The journal one failed in 6 of 14 runs on your original code. Each now waits for the result first. The wellbeing suite then passed 2 of 2 runs; the other two passed once each. This is a small sample.

**Existing and left alone:** the 4 "no console errors" failures and the websocket failure only happen because this sandbox cannot reach the fake database host. They should pass in a real environment, but I could not prove that here.

**Introduced by me during the work, caught and fixed:** page transition that discarded the admin "Saved." message; theme control that collided with a test; chat timestamp contrast; US numbers shown to Pakistani phones set to English (US); policy text that would have shown raw `#` and `*`; the main script ballooning after a first PWA version (Lighthouse 75 to 91+); unsaved journal text discarded by menu links. Each has its own check.

## 7. Dependencies, one more note
None added beyond section 4. No analytics, ads, tracking or third-party scripts.

## 8. Accessibility findings

- **Automated:** axe (WCAG 2.0/2.1/2.2 A and AA) on 15 pages (Home, Get Help, Calm Center, exercise, active session, 2-minute reset, Learn, Search, Sign in, a policy page, Professional Help, 404, Dashboard, Mood, Journal editor) in 5 combinations (English dark, light and high contrast; Urdu dark and light) on desktop and on a phone: 150 runs, **0 violations**. Lighthouse accessibility: 100 in all 13 runs.
- **Keyboard behaviours tested:** More menu and mobile menu (Escape closes, focus returns), full-screen session (focus lands on Pause, Escape stops, focus returns to Start), Esc-twice, tab order of header controls.
- **Not done:** no testing with a real screen reader (NVDA, VoiceOver, TalkBack), including with Urdu; no browser-zoom to 200% test (larger-text mode at 320 px was tested and does not overflow); no switch-control or voice-control testing.
- **Known minor:** disabled buttons use 50% opacity (contrast 1.6–2.5:1). WCAG exempts disabled controls, but low-vision users may find them hard to see.

## 9. Contrast measurements (computed, 69 pairs, 0 failures)

Targets: 4.5:1 for text, 3:1 for borders and focus rings.

| Pair | Dark | Light | High contrast |
|---|---|---|---|
| Body text on page | 16.0 | 13.9 | 21.0 |
| Muted text on card | 8.5 | 6.5 | 16.6 |
| Links / accent text on page | 9.7 | 5.8 | 17.4 |
| Primary button label | 9.6 | 6.3 | 17.4 |
| Green support button | 10.0 | 5.8 | 17.0 |
| Warning / error text | 11.6 / 8.8 | 5.5 / 6.4 | 15.8 / 10.8 |
| Placeholder on input | 9.6 | 6.2 | 17.6 |
| Input border on card (needs 3) | **4.0** | 4.3 | 19.8 |
| Focus ring on page (needs 3) | 9.7 | 5.8 | 17.4 |
| Muted text on alert tints (4 kinds) | 7.9–8.2 | 5.2–5.4 | 14.9–15.7 |

Tightest margins: light-theme input border on the page 4.04:1 and dark-theme input border on a card 3.98:1 (both against 3:1). Hover and pressed states are brightness or background changes of the same pairs. In addition, axe's own contrast rule passed on every rendered page in section 8.

## 10. Responsive verification

49 page and size combinations (9 pages at 320, 375, 768 and 1280 px; Urdu at 320, 390 and 1280; larger text at 320): no horizontal overflow; "Get help now" visible in the header in all; no overlapping header controls; bottom bar never covers the header and appears only below 768 px; no control under 24 px (WCAG 2.2 minimum); after two small fixes every control is at least 44 px. At 320–360 px "Get help now" wraps to two lines (usable, slightly tight). Not tested: real on-screen keyboards, real notches and safe areas, landscape.

## 11. Safety and regression results (29 checks, all pass)

| Requirement | Evidence |
|---|---|
| Get help always reachable | Visible and not covered on 20 routes at 320 and 1280 px |
| Emergency destinations correct | 1122 → `tel:1122`; 0311-7786264 → `tel:03117786264`; 85258 → `sms:85258`; same in Urdu |
| Help during an exercise | "I need help" link present; leaving mid-exercise leaves no errors or leftover timers |
| Pause / resume / stop | Pause froze the clock for 2 s; Resume continued; Stop returned to Ready |
| Reduced motion effective | Normal motion: orb size 1 → 0.70; reduced motion: constant 0.8 across all four phases |
| Leave quickly | Works on a phone; instant even with unsaved journal text; never blocked by a prompt |
| Nothing overlaps emergency actions | Section 10 |
| Auth unchanged | Signed-out visits to journal, dashboard, mood, admin, volunteer queue, supervisor and safeguarding show no private content; signed-in user without a role is refused on admin, supervisor and safeguarding |
| Private data not cached | Cache held only this site's files, none from the database or sign-in; journal text found in no cached file and no browser storage |
| Offline messaging truthful | Offline: 2-minute reset loads, breathing runs, calm content shows the reviewed saved copy, emergency numbers show from the saved copy with its warning, Urdu works offline; notice says only that |
| Urdu does not break essential flows | Get Help, session and 2-minute reset tested in Urdu; layout mirrors; no overflow |

## 12. Bundle size and Lighthouse (same machine, mobile profile, gzip enabled)

| | Original | Final |
|---|---|---|
| Main script | 603.1 KB (173.7 KB gzip) | 646.7 KB (187.7 KB gzip) |
| Styles | 18.1 KB (4.5 KB gzip) | 31.4 KB (7.5 KB gzip) |
| Urdu text | n/a | 18.4 KB (5.5 KB gzip), loaded on demand |
| Whole build | 1,064 KB | 1,756 KB (includes fonts, icons, worker) |
| Home: transferred | 192 KiB | 262 KiB |

| Lighthouse, Home | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| Original performance | 79 (cold start, TBT 720 ms) | 96 | 97 |
| Final performance | 95 | 94 | 90 |
| Both: accessibility / best practices / layout shift | 100 / 100 / 0 in all runs | | |
| LCP (original → final) | 2.1 s → 2.3 s | | |

Calm Center, 2 runs each: original 81 and 81; final 83 and 83 (best practices 96 for both, from the sandbox's unreachable database host). Only Home and the Calm Center were measured. Lighthouse here is throttled and run on a single-core sandbox over a local server, so use the numbers to compare, not as production scores.

## 13. Decisions awaiting your approval

1. **New wording that makes safety or privacy statements:** the footer privacy tip about private windows; the one-time Leave-quickly note; the "You're offline…" notice; the 73 safety-marked Urdu strings (see `urdu-translation-review.md`).
2. **Not added, because it needs approval:** a "What if I'm not sure it's an emergency?" section on Get Help.
3. **Leave quickly goes to Google.** Change `QUICK_EXIT_URL` if you prefer another site.
4. **Policy pages** (privacy, terms and so on) were drafted by me and need legal review. The privacy policy states a hosting region (India / Mumbai if you used my last SQL); confirm the real region in the Supabase dashboard.
5. **Emergency numbers:** you asked to mark all as verified. Five came from a single directory page each (Umang, Taskeen, Sehat Tahaffuz 1166, Vandrevala, CALM); call them before relying on the "verified" label.
6. **Urdu font style:** Naskh (approved) versus Nastaliq (what many Pakistani readers expect).
7. **Auto-selecting Urdu from the browser language:** currently off, because the text is unreviewed.

## 14. Known limitations and recommended next steps

**Not implemented:** ambient background sound (optional in your brief); a sticky emergency bar (the bottom bar's Get help covers it); new breadcrumbs (existing pages already had back links); draft saving or autosave in the journal (it would break your design that text is never stored); Urdu for staff, sign-in, journal, mood, volunteer and directory pages and for database-driven content (exercise, article and resource text stay English until the database translations are filled in).

**Not tested:** real phones, Safari, Firefox, real screen readers, real add-to-home-screen install, other pages in Lighthouse, load testing.

**Before launch:**
1. Have a native Urdu speaker (ideally with mental-health experience) review the SAFETY rows.
2. Serve `sw.js` and `index.html` with `Cache-Control: no-cache`, over HTTPS, with single-page-app fallback to `index.html`.
3. Test on one real Android phone and one iPhone, including install and offline.
4. Run the audit scripts (below) against your staging site.
5. Have a legal reviewer read the policy pages.

**Rerunning my checks:** `scripts/qa-a11y.mjs`, `qa-responsive.mjs`, `qa-safety.mjs`, `qa-reduced-motion.mjs`. Build with the fake Supabase settings, start `npx vite preview --outDir dist-e2e --port 4173`, then `node scripts/qa-a11y.mjs desktop` (and `phone`) and so on.
