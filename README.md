# TRIWAYS Logistics

French-language logistics website built with Next.js App Router, React, TypeScript, Tailwind CSS and Framer Motion.

## Local development

Use Node.js 24 LTS and npm. The project uses `package-lock.json` to pin its dependencies.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production verification

The build downloads the existing Google fonts. Run it with network access.

```sh
npm run lint
npm run build
npm run typecheck
npm run package:standalone
npm run test:production
npx playwright install chromium
npm run test:browser
```

The production and browser tests start and stop their own local standalone servers. The browser test uses Chromium. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` only if an existing compatible browser executable is needed.

After packaging, run the standalone server locally:

```sh
HOSTNAME=127.0.0.1 PORT=3000 npm run start:standalone
```

## Pages and project structure

- `src/app/` contains the four public routes (`/`, `/services`, `/qui-sommes-nous`, `/contact`), the shared layout and 404 page.
- `src/components/pages/` and `src/components/sections/` contain the existing page and section designs.
- `src/lib/translations.ts` contains French and future English copy.
- `src/assets/` contains brand, photography and other imported media. Gallery images are maintained separately by the owner.
- `public/media/` contains MP4 and WebM versions of the company video.
- `scripts/` contains standalone packaging and production verification.
- `seo/SEO-PROGRESS.md` and `docs/CONVERSATION-HANDOFF.md` describe the project plan and state.

The production output is a Node.js standalone server for VM hosting. The old WordPress deployment checklist and ZIP archive refer to the previous Vite deployment. The Node VM deployment guide is planned for Step 3.
