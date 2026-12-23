# TRIWAYS — handoff for the next conversation

Updated: 23 December 2026. Read this file first, then `seo/SEO-PROGRESS.md` and the current Git status.

## Current status

Step 1 was approved. Step 2 migration and verification were completed on branch `codex/step-2-verification`, which has been pushed to GitHub. The full Linux production and Chromium workflow passed on commit `d9f26b3`. Step 3 remains pending explicit user approval.

Repository: https://github.com/badreddine55/TRIWAYS
Baseline before migration: `c1e2ab7`. The `main` and `origin/codex/nextjs-migration` refs both pointed to `73a00a1` at the start of Step 2 verification.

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

## Step 2 fixes and verification

- Reproduced the service 02 scroll offset, missed alignment on history navigation to service 01, and incorrect scroll restoration on plain `/services`. URL-driven selection now synchronizes with hash changes, back/forward and same-route link navigation. Panel layout settles before positioning the selected header, while manual accordion toggles retain their animation.
- Without JavaScript, all three service descriptions and subservice content are visible and accessible. The server HTML keeps the headers disabled and expanded until hydration enables the single-open accordion and applies `aria-hidden`/`inert` to closed panels.
- Added accessible names to the mobile menu, slideshow and video controls. The video controls remain available on touch screens and with keyboard focus even after the desktop auto-hide timeout. Removed the duplicate main landmark on the about page.
- Updated the README and shadcn component configuration for the Next.js layout. The old WordPress deployment checklist is historical.
- Resolved 19 reported npm advisories through compatible updates within existing dependency ranges, without changing Next.js 16.4.6. Added Playwright 1.66.1 and browser regression coverage to CI. Final `npm audit` reported zero known vulnerabilities.
- Confirmed all 23 tracked gallery assets are identical to the pre-migration commit `c1e2ab7`.

Verification on macOS with Node 24.24.0, npm 11.21.3, and Playwright Chromium:

- `npm run lint`, `npm run build`, `npm run typecheck`, `npm run package:standalone`, and `npm run test:production` pass. The four pages are prerendered and return HTTP 200, unknown routes return actual HTTP 404, 62 asset URLs return successfully, and both MP4 and WebM support byte-range requests. All six full French service and transport-mode descriptions are present in the server HTML. The home page has one stable H1 and the English control remains disabled.
- `npm run test:browser` passes at 1440×900 and 375×812. It covers all four pages and images, all three home-service links, fragment reloads, same-route and cross-route back/forward navigation, plain services reset, interactive accordion, slideshow (including desktop autoplay), touch video playback and seeking, mobile navigation, contact selection, and service accessibility with JavaScript disabled. The browser reported no page errors.
- Desktop/mobile visual review compared the production Next.js site against a freshly rebuilt Vite reference from `c1e2ab7` at 1440×900 and 375×812. Page widths, total page heights, section heights, images, typography and overall composition matched at both sizes. The Next page reveals important content immediately, correcting the old scroll-triggered visibility behavior. Animated elements and responsive image encoding can vary by capture timing; this is a visual comparison, not a pixel-level equivalence assertion.
- GitHub Actions workflow runs 51320653094 and 51320652833 passed on the prior `73a00a1` checkpoint. GitHub accepted the existing SSH identity after it was loaded from the macOS Keychain. Repository-local SSH configuration now selects that identity and uses the Keychain and agent. The full Step 2 branch was pushed successfully.
- The first expanded GitHub run [51356314713](https://github.com/badreddine55/TRIWAYS/actions/runs/51356314713) passed install, lint, build, type checking, standalone packaging and the production smoke tests. The Chromium test timed out while seeking forward in the video. Synchronizing the media duration when metadata is already loaded and reading the live video duration when seeking fixes the metadata timing dependency. The browser test also verifies that the seek slider has the actual video duration.
- The same CI run warned that checkout and setup-node v4 target deprecated Node 20. Both actions have been updated to v7 with Node 24 support.
- The corrected workflow [51357067436](https://github.com/badreddine55/TRIWAYS/actions/runs/51357067436) passed on commit `d9f26b3`. Every build, production and desktop/mobile Chromium test passed on the Linux runner. The remote npm installation reported zero known vulnerabilities, and the Node 20 action warning was resolved. The same revised suite passed locally on macOS.

## Remaining issues and planned work

- No known Step 2 test failures remain. Both the local and GitHub verification suites passed.
- The build emits two non-blocking warnings for the existing `ss1.avif` and `ss2.avif` imports because Turbopack emits the original files without build-time encoding. These files loaded successfully in the remote and local browser tests and were visually checked. No Lighthouse or Core Web Vitals score was measured.

- Step 2 preserves the existing visible page copy, including the historical English gallery caption. Contact still lacks an H1 and retains the existing mailto form. Address those in the approved SEO/contact phase.

## Next action

Present the Step 2 results to the user and wait for approval to start Step 3. Do not begin SEO metadata, schema, email delivery, or VM configuration work until approval is received. The page-by-page SEO checklist is still pending.

## Commands

Use npm and a supported Node LTS (CI uses Node 24):

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm run package:standalone
npm run test:production
npx playwright install chromium
npm run test:browser
HOSTNAME=127.0.0.1 PORT=3000 npm run start:standalone
```

Development: `npm run dev` (port 3000). The production smoke test and browser test start and stop local standalone servers on ports 4317 (`TEST_PORT`) and 4318 (`BROWSER_TEST_PORT`). In this Mac session the official standalone Node runtime was extracted to `/tmp/triways-node` and Playwright browsers to `/tmp/triways-playwright` because system npm was unavailable. These temporary tool paths may need to be recreated in a new session. Build-time Google font fetching requires network access. Do not commit `.next`, node_modules, temporary logs, secrets, or local preview output.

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

“Read docs/CONVERSATION-HANDOFF.md and seo/SEO-PROGRESS.md, check the current verification branch and user approval status, and keep all gallery assets intact. Step 3 requires explicit approval and verified business facts.”
