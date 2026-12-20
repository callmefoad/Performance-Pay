# SEO.md — Performance-Pay

> Repo: https://github.com/callmefoad/Performance-Pay  |  Branch: `main`  |  Priority: **P0**  |  Type: internal tool (keep private)
> Live/preview: https://performance-pay.vercel.app  |  Production domain: none: internal tool, no public domain wanted
> Written 2026-12-20 from the Dec 18 audit sweep (`audits/reviews/seo.md`), GitHub repo metadata and the master playbook. Read `2026-SEO-MASTER-PLAYBOOK.md` for the algorithm background; this file is the site-specific plan.

## 1. AI Execution Rules (for GPT / Claude)
**What this is:** Performance Pay: IDS performance-pay (payroll/commission) system (TypeScript). The GitHub repo is PUBLIC. **Market:** Internal staff users only; not a search-acquisition surface.

1. Preserve the existing visual design. Taylor does NOT want de-vibe-coded redesigns; touch layout/CSS only to fix a documented SEO, mobile-usability, CWV or Clarity-friction bug.
2. Never fabricate phone numbers, addresses, license numbers, years in business, reviews, ratings, awards, client names or stats. Missing fact => leave `[NEEDS OWNER INPUT]` in copy and OMIT that JSON-LD property.
3. One canonical host per site, self-referencing canonicals, sitemap lists only 200/indexable canonical URLs, *.vercel.app previews send `X-Robots-Tag: noindex`.
4. Every page: one `<h1>`, unique `<title>` (<=60 chars), unique meta description (140-160 chars), visible-content-matching JSON-LD, descriptive internal anchors.
5. Load GA4 and Clarity with `afterInteractive`/async so they never block LCP; verify consent/privacy copy matches what is collected.
6. Run build + typecheck + the Pre-Deploy Checklist (section 7) before every commit; open a PR, do not push to main without Taylor's OK.

**Protected constraints for THIS repo:**
- This is NOT a ranking project. Goal is the opposite: keep every route out of Google and AI crawlers, and protect data.
- Never put client, policy, payroll, premium or personal data in metadata, page titles, sitemap, public repo files or analytics event parameters (GA4/Clarity must mask inputs).
- Do not add marketing copy, sitemap entries or schema to app routes.

## 2. Brutal Current-State Audit
_Audited: https://performance-pay.vercel.app | sitemap URLs: 0 | pages checked: 5 (Dec 18 sweep; Search Console, rankings and backlinks NOT checked)_

- **[P1]** [indexability] Internal payroll app: all 5 pages are indexable (no noindex, no robots.txt), title 'Performance Pay' is duplicated on all, 2 H1s each. -> Fix: add noindex (meta or X-Robots-Tag) and auth so payroll data isn't exposed.
- **[P2]** [descriptions] Duplicate meta description on multiple pages. -> Fix: unique 140-160 char description per page.
- [P0] [SECURITY] The GitHub repo callmefoad/Performance-Pay is public (the only public web app repo besides the OSS tools): confirm no employee names, pay figures, keys or .env values exist in the repo or git history; make it private unless it is intentionally open source.
- [P1] [live exposure] Production pages were publicly reachable and indexable on Dec 18.
- **Verdict:** 0 P0 / 1 P1 / 1 P2 measured by the sweep. P1 as measured: all 5 pages were indexable with no auth, no robots and identical titles on a payroll app. Treat as a data-exposure incident until proven otherwise.

## 3. Niche Deep Dive, High-Intent Keywords & Market-Leader Pattern
**Searcher reality:** No organic demand to capture. The only searches that matter are brand/name look-ups by staff and accidental discovery of the URL. Index exposure = risk, not traffic.

| Keyword cluster | Target queries (validate volume in GSC/Ads Keyword Planner before committing) | Lands on |
|---|---|---|
| Brand look-ups (defend only) | [tool name] login; [company] internal tool | Not indexed; staff use bookmarks/SSO |
| Accidental discovery | site:[domain] inurl:admin; [tool name] demo | Must return nothing |
| Public marketing (optional) | only if Taylor decides to productize this tool | Separate marketing site, never the app host |

**Market leaders to model (do not reinvent the wheel):**
- **Salesforce / HubSpot app hosts** — Marketing site and product app live on different hosts; app host sends noindex, requires auth, and exposes only a login page.
- **Vercel Deployment Protection / SSO** — Use platform-level auth (as the Dec 18 audit saw on Insurance-CRM) in addition to app auth.
- **Stripe dashboard** — Generic login title, no data in titles.

**Standout angles unique to this project:**
1. Defense: X-Robots-Tag noindex,nofollow header on every response + robots.txt Disallow: / (belt and suspenders).
2. Defense: generic titles ('Sign in') so cached or shared URLs leak nothing.
3. Defense: auth on all routes including API; Vercel Deployment Protection for previews.
4. If productized later: build a separate marketing site with the playbook in the SaaS template (see CartSortAI).

## 4. Anti-Thin-Page Wireframes & Exact Photo Placement
Rule: shared layout bones across siblings, but >=45% unique, verifiable content per URL. If a page cannot fill its unique modules with real facts, `noindex` it or merge it into its hub. Not applicable: thin/utility pages are expected in an internal tool. Never publish them.

**Login page (only public surface)** (`/login`)
  1. Generic title and H1 ('Sign in'); no tool description in meta.
  2. Meta robots noindex,nofollow + X-Robots-Tag header.
  3. No sitemap or robots allow rules; robots.txt Disallow: /.
  4. No analytics params containing user, client or policy identifiers.

**Authenticated app routes** (`/*`)
  1. Server-side auth check before render (no data in HTML for logged-out users).
  2. Titles are generic per route ('Quotes', 'Renewals') with no client names.
  3. Error pages (404/500) generic and noindex.

**Photo slots (real photos only; stock only where marked, never as proof):**

| Slot | What goes here | Caption / alt rule |
|---|---|---|
| Screenshots for docs | Only with fake/seed data | Never real client data; blur or use seed accounts |
| Brand logo | Company-approved logo | Alt: company name |
| Marketing imagery | None on app host | n/a |
| Training videos | Hosted privately | Not on public routes |

File rules: WebP/AVIF, explicit width/height, hero `priority` + preload, others `loading=lazy`, descriptive filenames (`performance-pay-<subject>-<place>.webp`), strip EXIF GPS.

## 5. GA4 + Microsoft Clarity Optimization Loop
**GA4 key events to confirm/wire:** `login_success (no user id)`, `feature_used (generic names only)`, `error_shown`, `report_exported (count only)`. Pass `page_path`, `cta_location` and `service_or_topic` on each.

**Clarity weekly checks (filter Mobile first):**
- Mask all inputs and text content that could show client/PII data before enabling Clarity.
- Rage clicks on primary actions (quote, renew, submit) for UX.
- Dead clicks on tables/filters.
- JS errors (functional bugs).
- Standard: rage clicks, dead clicks, quick-backs >10%, JS console errors, scroll depth <50% on money pages. Each finding becomes a commit or a logged decision.

## 6. Prioritized Sprint Backlog
**Sprint 1 — P0/P1 technical + trust fixes (ship first)**
- [ ] [P1] indexability: add noindex (meta or X-Robots-Tag) and auth so payroll data isn't exposed.
- [ ] Add authentication to every route; add noindex + X-Robots-Tag; add robots.txt Disallow: /.
- [ ] Request removal of any already-indexed URLs in Search Console (Removals tool) once noindex/auth ship.
- [ ] Make the repo private (Taylor decision) and rotate any secrets found.

**Sprint 2 — Content, wireframes and photos**
- [ ] Document the noindex/auth policy in README; add a test that fetches 5 routes while logged out and asserts noindex + redirect to login.
- [ ] Add uptime/error monitoring.

**Sprint 3 — AI Overviews/GEO and authority**
- [ ] If this becomes a product: spin up a separate public site (SoftwareApplication schema, comparison pages, docs).
- [ ] Review who has repo access and rotate any exposed keys.

## 7. Pre-Deploy Verification Checklist
- [ ] `npm run build` and typecheck pass; no new console errors on mobile.
- [ ] `/robots.txt` and `/sitemap.xml` return 200 to a Googlebot UA; sitemap URLs are 200, canonical, indexable and on the production host.
- [ ] View-source on 3 page types: one h1, unique title/description, self-canonical, JSON-LD parses (Rich Results Test) and matches visible content.
- [ ] Preview deployment sends noindex; production does not. No staging/`vercel.app` URLs in canonicals, sitemap or schema.
- [ ] No placeholder phone/email/address/review text ships. Every `[NEEDS OWNER INPUT]` is either resolved or its schema property omitted.
- [ ] curl -I every public route: X-Robots-Tag noindex, no 200 for protected data.
- [ ] Search 'site:<domain>' returns zero results after recrawl.
- [ ] Mobile check at 375px: phone/CTA visible without scrolling, no horizontal overflow, LCP image preloaded.
- [ ] GA4 DebugView shows the key events firing once; Clarity session recording appears.

