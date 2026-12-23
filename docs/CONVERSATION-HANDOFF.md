# TRIWAYS — handoff for the next conversation

Updated: 23 December 2026. Read this file first, then `seo/SEO-PROGRESS.md` and the current Git status.

## Current status

The user requested that all current work be saved to GitHub with this handoff so they can start a new conversation. This is a migration checkpoint, **not a declaration that Step 2 is fully verified**. Step 3 has not started.

Repository: https://github.com/badreddine55/TRIWAYS
Working branch: `codex/nextjs-migration`. The user also previously authorized merging everything into `main`.
The interrupted migration was already in commit `e74550c`; this checkpoint contains build/lint/type fixes, navigation adjustments, production smoke tests, CI, and this document.

## User decisions and boundaries

- Migrate Vite + React Router + react-helmet-async to Next.js App Router, TypeScript and Tailwind.
- Step 1 was approved, including a stable home H1 and temporarily disabled EN control.
- Complete Step 2 with the same four URLs, design, copy, assets and interactive behavior. Stop before Step 3 and wait for approval.
- Do not touch `src/assets/gallery/`. The user will replace those images later. Git diff against `c1e2ab7` shows no gallery changes at this checkpoint.
- French now; English later on separate URLs; no Arabic yet.
- All service accordion descriptions must exist in server-rendered HTML, including closed panels.
- Home service links must open the matching service via `/services#service-01`, `#service-02`, or `#service-03`. Plain `/services` opens 01. Ordinary route navigation starts at the top.
- Important content must not start hidden/opacity 0 and depend on JavaScript to appear.
- Unknown paths must return HTTP 404.
- Hosting is a VM with a Node.js server, not static export. Use `output: 'standalone'`.
- Do not invent business facts, claims, numbers, reviews, canonical domain, or schema data.
- Check current official Next.js docs before further API/version changes. The installed pin is 16.4.6, verified during the earlier migration work; do not assume it remains latest today.

## What has been implemented

- App Router routes: `src/app/page.tsx`, `services/page.tsx`, `qui-sommes-nous/page.tsx`, `contact/page.tsx`.
- Shared `src/app/layout.tsx`, `globals.css`, and `not-found.tsx`.
- Existing pages moved to `src/components/pages/`; sections to `src/components/sections/`. Route wrappers render the existing interactive client components.
- Router links replaced by `next/link`; route state by Next navigation and URL fragments.
- Removed the Vite entry/config and old router/Helmet/react-snap dependencies. Minimal route titles use Next metadata; full SEO metadata is deferred.
- Home slideshow preserved with one stable H1 in HTML. EN control disabled. Motion entrance states changed to keep initial content visible.
- Static image imports adapted for Next; `next/image` used for hero/service/partner images where appropriate. Gallery assets left intact.
- Existing video files copied to `public/media/company-video.mp4` and `.webm`; poster and metadata preloading retained.
- Fonts use `next/font/google` with existing Syne, DM Sans and JetBrains Mono families and swap display.
- Standalone packaging: `scripts/package-standalone.mjs` copies `public` and `.next/static` into `.next/standalone`.
- Fixed TypeScript issues in page/button props, removed unnecessary `any` types, fixed hook/lint issues and mobile menu close handlers.
- Fixed incompatible Tailwind helper syntax that had prevented CSS compilation; Tailwind config now uses ESM.
- Removed obsolete Vite fast-refresh lint dependency. npm/package-lock.json is the active package manager/lockfile; removed stale root pnpm-lock.yaml. Historical backup files remain untouched.
- Added `scripts/verify-production.mjs` and `.github/workflows/ci.yml` (Node 24, npm ci, lint, build, typecheck, standalone packaging, production smoke tests).

## Verification evidence and limits

The previous work session successfully ran:

- `npm run lint`
- `npm run build` (four routes prerendered)
- `npm run typecheck`
- `npm run package:standalone`
- `npm run test:production`: all four routes HTTP 200, French HTML, titles, stable home H1, service panels in HTML, disabled EN, real HTTP 404 for unknown paths, 62 asset URLs, MP4/WebM byte-range requests.

At the 23 December checkpoint, lint and TypeScript checks were rerun successfully on the current source. The earlier build and production-smoke passes preceded the final CustomEvent navigation adjustment. Do not describe them as verification of every final change. Temporary logs under `/tmp` are no longer available. Re-run the full checks on the current commit and inspect GitHub Actions before declaring Step 2 complete.

Browser checks rendered the new home page and confirmed that clicking the customs service opened panel 02. **However, its final scroll position was incorrect** (the service header ended above the viewport). A plain services navigation also showed a possible selection timing issue. Fixes were applied (`scroll={false}` on home deep links and explicit destination hash in the same-route custom event), but were not browser-retested before this checkpoint.

Full four-page desktop/mobile visual comparison remains unfinished. A saved Vite `dist/` was used locally as a baseline, but it is ignored by Git and may not exist in a new checkout. Screenshots, preview tabs and local servers are not reliable persistent evidence. Do not claim pixel parity or a Lighthouse score.

Build warnings included Turbopack emitting existing AVIF imports without build-time encoding; image URLs passed the smoke checks. npm install reported 17 audit findings (1 low, 10 moderate, 6 high) in that session; these were not triaged or blindly auto-fixed. Reassess current dependency findings separately before deployment.

## First tasks for the next conversation

1. Inspect Git status and this checkpoint; use a `codex/` branch for continued work.
2. Run the full verification commands below and inspect CI results.
3. Re-test/fix deep links 01/02/03, direct reload with fragments, plain services default, same-route navigation, browser back/forward, and home mid-page → about scrolling to top.
4. Re-test mobile menu open/close/navigation, slideshow, video controls and all images.
5. Compare all four pages against the Vite version at desktop/mobile sizes. Preserve copy and design.
6. Check no-JavaScript service accessibility: the layout's noscript CSS opens panels visually, while closed panels currently carry `aria-hidden`/`inert`. Resolve this mismatch without losing the server HTML content or interactive accordion accessibility.
7. Strengthen smoke-test assertions if needed: current checks confirm panel IDs and service terms, not every complete description. Contact currently lacks an H1; assess under the planned SEO phase rather than silently rewriting copy.
8. Replace the obsolete Vite template README with accurate Next instructions; document final Step 2 verification and update `seo/SEO-PROGRESS.md` only once completion is substantiated.
9. Show results and STOP before Step 3.

## Commands

Use npm and a supported Node LTS (CI uses Node 24):

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm run package:standalone
npm run test:production
HOSTNAME=127.0.0.1 PORT=3000 npm run start:standalone
```

Development: `npm run dev` (port 3000). The production smoke test starts and stops its own standalone server on port 4317 (`TEST_PORT` can override it). Build-time Google font fetching requires network access. Do not commit `.next`, node_modules, temporary logs, secrets, or local preview output.

For deployment, transfer the packaged `.next/standalone/` directory and run its `server.js` using a compatible OS/architecture and Node version. Full VM deployment documentation is intentionally deferred to Step 3. A precise minimum build RAM was not measured; recommend building in CI and transferring the artifact. If building on the VM, budget at least 4 GB as a practical starting point (8 GB provides headroom), not a guaranteed measured minimum.

## Step 3 — pending user approval and facts

Await real canonical domain, verified business name/address/phones/emails/socials/founding year, email provider, and GSC data. Bracketed placeholders in earlier prompts were not real answers. Keep GSC as “No data” until supplied.

Planned work: metadataBase/canonicals/title template/OG/Twitter, route Metadata API, sitemap/robots, verified Organization/LocalBusiness JSON-LD, language/hreflang-ready structure, and real contact delivery with validation/spam protection and confirmed-send success state. Current mailto behavior remains until then.

Also add the VM guide in Step 3: Node LTS, PM2 or systemd, Nginx, Let's Encrypt HTTPS, gzip/brotli availability, static cache headers, HTTP→HTTPS and www/non-www redirects, firewall, deploy/update process, and build resource guidance.

## SEO work after migration

`seo/SEO-PROGRESS.md` is the source of truth for the keyword mapping and page build order. Supporting files: `seo/keywords-merged.csv` and `seo/01_...` through `06_...` research documents. Do not mark SEO pages complete just because their routes were migrated.

Step 4 starts with `/services` (C01 service hub): brief, on-page SEO, copy with `[ADD REAL: ...]` placeholders, internal links, FAQ, schema, BEFORE/AFTER. Then ask “Approve this page and move to the next one?” Stop. Continue one page per approved turn, updating the checklist.

## Earlier context

Earlier requests covered broken image paths, brand logo integration, performance optimization excluding gallery assets, service-specific navigation, and scroll resets. Brand source files supplied by the user were `/home/pedro/Downloads/Triways_Identity_Package/Triways_Brand_Guidelines.pdf` and its `logos/` directory. A longer SEO request was supplied as `/home/pedro/.codex/attachments/11ac4406-6346-41fa-b5fd-fbedcc9e1815/Pasted text.txt`. These are local references, not guaranteed present in another checkout. Preserve the existing SEO plan instead of reconstructing facts from memory.

## Suggested opening message for the new conversation

“Read docs/CONVERSATION-HANDOFF.md and seo/SEO-PROGRESS.md. Continue Step 2 from the current GitHub checkpoint, finish navigation and visual verification, run the build/tests, and report results. Do not start Step 3 or touch src/assets/gallery/.”
