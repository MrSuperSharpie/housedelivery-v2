# The House Delivery Advantage

A standalone public-facing experience at `/advantage`, prepared for private review on 2026-11-30. Production publication and website navigation placement require the user's explicit approval.

## Protected review preview

- URL: https://housedelivery-v2-kg28rvuzp-edavis-animalmarkets-projects.vercel.app/advantage
- Deployment: `dpl_3QiqCw6KcVUWS5PXk7UWC5DvwPpa` — READY, preview.
- Project: `prj_sAbWmbKd31KAkSvkugVp2udEPK49` (`housedelivery-v2`).
- Team: `team_a4BOcAiKXJr7KqOHfqPLvAIP`.
- Existing Vercel authentication remains enabled. Unauthenticated requests redirect to authentication; authenticated requests return 200. No share-link bypass was created for this work.
- This review deployment deliberately contains only `/advantage` and its assets. **Do not promote it to production.** A future approved release must integrate this branch's additions into the then-current complete application.
- No production alias, protection setting, global navigation, sitemap, existing customer journey or Executive source was changed. No GitHub push was made.

## Production baseline and rollback point

Recorded before implementation, and confirmed unchanged after preview deployment:

- `www.housedelivery.ca` → `dpl_3W1HvQ83BH9BXeKG9RV23sHj3Lgu`.
- Immutable production URL: `housedelivery-v2-7o5xvglib-edavis-animalmarkets-projects.vercel.app`.
- Production alias `updatedAt`: `1795654912471`.
- Approved Executive source: `release/executive-experience`, `96e2b38b9a4bcaf88d13b3a97b830cbfe57564f9`.
- Feature branch: `feature/house-delivery-advantage`, based on that release branch.
- Isolated worktree: `/private/tmp/hd-advantage-20261130`; application directory: `housedelivery-v2`.
- The original checkout remains on `house-pricing-preview` at `33b9cc1`, with its pre-existing modified, deleted and untracked files preserved.

The live Executive document was downloaded before coding. The feature worktree's prerendered `/executive` HTML exactly matches that production document; its CSS and JavaScript also match production byte for byte. The current production deployment was a CLI deployment without Git SHA metadata, so no unverified full-site source SHA is asserted.

Production Executive HTML SHA-256:

`df4eac5c41b91a0a9163c7786686bea3f80667d149879a9ff265b389030a9d55`

The immutable production deployment above is the recorded rollback point. No rollback is needed for this preview-only work, and none was performed.

## Experience and implementation

The approved Executive identity is carried forward: locally served Geist, editorial Georgia, deep green-black, ivory, warm gold, generous composition, and existing architectural imagery. The central visual is a photographic triptych of structure, inclusions and site preparation, linked by a finite simultaneous animation with pause, resume and replay controls.

Six explorable stages cover design and personalization, engineering and design freeze, parallel execution, delivery and structural assembly, interior completion and community participation, and inspection and occupancy. The initial interactive view opens on parallel execution to make the central advantage immediately explorable. All six stages are present in the HTML. Without JavaScript they remain readable in sequence with working native disclosures and anchor links.

Each workstream has its own explanation and downstream relationship: structure and site readiness meet at structural assembly; inclusions continue into installation and completion. The animation is explicitly illustrative, not a construction schedule. The seven-day structural assembly message is qualified by design, site, crew, weather and readiness conditions and is distinguished from weather-tight completion and occupancy.

An interactive scale study illustrates 1, 20, 50, 100 and 500+ homes. It explicitly does not represent committed orders or production capacity. Founder experience, national and Indigenous-owned positioning, qualified construction responsibilities and community participation are stated without exposing partner identities or commercial information.

Files:

- `src/app/advantage/route.ts`: prerendered HTML route using the same independent-document pattern as Executive.
- `src/lib/advantage/template.html`: complete semantic page and no-JavaScript content.
- `public/advantage/experience.css`: isolated visual styles and responsive layouts.
- `public/advantage/experience.js`: stage navigation, workstream selection, finite animation and scale study.
- `public/advantage/assets/`: optimized derivatives of existing approved imagery, font and logo; approximately 1.2 MB total experience assets including source files.
- `scripts/package-advantage-preview.mjs`: preview-only Build Output API packaging with project/team guards.
- `scripts/verify-advantage.mjs`: remote-browser interaction and responsive checks; refuses localhost URLs.
- `scripts/audit-advantage.mjs`: optional automated accessibility audit.

Asset provenance:

| New image | Existing source |
| --- | --- |
| architecture / architecture-mobile | Executive architecture images |
| interior | Executive stunning-interiors image |
| manufacturing | Executive cabinet-production image |
| belonging | Executive belonging image |
| assembly | Executive steel-erection image |
| structure | Homepage capabilities / structure-engineered |
| site | Journey / 07-site-preparation |

No new framework runtime, external requests, dependencies, data collection or external notifications are introduced by this page. The contact action opens the visitor's email client; it does not send a message.

## Verification

- Full application production build passes; `/advantage`, `/executive` and `/executive/brian` are prerendered.
- Existing application tests: **566 passed, 0 failed**.
- Full ESLint and TypeScript checks pass; focused lint also passes after final changes.
- Preview HTTP HTML exactly matches the source template and prerendered Next.js route.
- Automated accessibility: all six stages at 1440 px and 390 px; zero automated WCAG A/AA violations. Automated checks are complemented by visual and keyboard review and do not constitute accessibility certification.
- Remote browser suite and screenshots: `/tmp/hd-advantage-qa`; all checks passed; final results are recorded in `verification.txt`.

Final template / authenticated preview HTML SHA-256:

`f15f1a99a9186859dff144bf8b809ed93e87ac8401b0e46b4d5cacc1f31162a0`

The original checkout did not contain the required installed Next.js documentation. Official route-handler documentation was consulted first; after locked dependencies were installed in the isolated worktree, the Next.js 16.2.11 guide at `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md` was read and confirmed the implementation pattern.

The first Vercel monorepo build attempted to trace unrelated parent-app middleware. No parent code was altered. Building from the House Delivery app directory succeeds. The review preview uses the repository's existing isolated Build Output API approach, avoiding unrelated parent application deployment. No localhost preview or browser testing was used.

## Reproduce

From the isolated application's directory:

```sh
npm run build
npm run lint
npx tsc --noEmit
node --import tsx --test 'src/**/*.test.ts' 'src/**/*.test.tsx'
vercel env run -- node scripts/verify-advantage.mjs https://housedelivery-v2-kg28rvuzp-edavis-animalmarkets-projects.vercel.app/advantage
```

The browser suite uses installed Google Chrome and short-lived Vercel OIDC authentication, scoped only to the preview origin. It never logs or saves the token. The optional audit accepts `ADVANTAGE_AXE_MODULE` pointing to a separately installed `@axe-core/playwright` package. `ADVANTAGE_QA_OUTPUT` overrides the screenshot/result directory. The preserved audit results are in `accessibility.json`.

To package a new review build, pass a new absolute staging directory to `scripts/package-advantage-preview.mjs`, then deploy it with `vercel deploy --prebuilt --target preview` only. Preserve project protection. Future production integration, promotion, navigation placement or public launch remain outside this authorization.
