# Executive experience recovery — 2026-11-25

## Approved source

- Final design/copy: `feature/executive-experience-v2`, `f9c489975daae71f231ff3ecf6c76ecc25241cba`.
- Production integration: `f5219d2a7e1c922801b7d8892355f07ae04237f9`, directly based on `c791a63708278819d97201ba36a947ba632f5e3e`.
- CSS, hero-film code, imagery and both films match the final design bytes. The HTML body matches after normalizing production asset prefixes. Integration added canonical/social metadata and a 1200×630 share image.
- The original working directory and the separate final-design worktree were not used as release inputs or modified.

## One shared experience

`src/lib/executive/template.html` is the approved document. `render.ts` supplies only the contact label, email action, greeting and page URL. Static route handlers generate:

- `/executive`: Edgar Davis, CEO — edavis@housedelivery.ca
- `/executive/brian`: Brian Fong — bfong@housedelivery.ca

Both use the existing CSS, imagery, films and scripts under `public/executive/`. The former client-side Edgar-only email assignment was removed; the complete correct email action is rendered in HTML, including without JavaScript. Sharing retains the current route and strips arbitrary query parameters and fragments, as in the approved implementation. The legacy `/executive/index.html` redirects to `/executive`.

`render.test.ts` locks the approved Edgar HTML hash after normalizing the contact action, verifies representative parity, and verifies the asset hashes in `approved-assets.json`. No application dependency or non-executive customer journey was changed.

## Verification

Local production build, lint, TypeScript and all 566 tests passed. Both executive route handlers are prerendered. `scripts/verify-executive.mjs` is recovered from the final-design branch with contact selection added for Brian; run it against either route using `EXECUTIVE_QA_URL` and `EXECUTIVE_QA_OUTPUT`.

## Production hold / rollback

Publication is explicitly prohibited until the user personally reviews and approves both previews. Do not promote a deployment, push to `main`, change production aliases, or alter deployment protection as part of staging.

Production alias observed before recovery:

- Project: `prj_sAbWmbKd31KAkSvkugVp2udEPK49`
- Team: `team_a4BOcAiKXJr7KqOHfqPLvAIP`
- `www.housedelivery.ca` → `dpl_88dZH2c9CaS2QThu3WEWxYmQDVhK`
- URL: `housedelivery-v2-k7f94mdmy-edavis-animalmarkets-projects.vercel.app`
- Source baseline: `c791a63` (inspected source hashes match; original CLI deployment lacks Git SHA metadata).

The prior Edgar-only staged production build `dpl_5t2PHaBsWCiX7bkqMjrFLxmTdFba` is preserved but is not the two-representative review build. The original uncommitted `next-env.d.ts` generated import is deliberately excluded from the release commit.

## Review deployment and completed checks

- Reviewed runtime source: `5fca7aad6b062b20a5c2a4d08ae246d55f13aefc`.
- Preview deployment: `dpl_Fbt6p2dsiKDWoAjAzUoArjzzxXG3`, READY, preview environment.
- Edgar: https://housedelivery-v2-pj0q65m9r-edavis-animalmarkets-projects.vercel.app/executive
- Brian: https://housedelivery-v2-pj0q65m9r-edavis-animalmarkets-projects.vercel.app/executive/brian
- Temporary review-access URLs were delivered in the conversation; no bypass values are stored in this document. Deployment protection remains enabled.
- Both variants passed the preserved six-viewport browser suite, scroll progression, manual stage selection, community scales, film playback/pause/loop, video failure, data saver, reduced motion, keyboard and no-JavaScript checks.
- Fresh unauthenticated browser sessions opened each review link successfully. Live main HTML exactly matched the verified local build. Contact email, greeting, canonical URL, native share URL and no-JavaScript contact were verified for both representatives.
- Main HTML is identical after contact normalization. Desktop screenshots passed visual parity; measured mean channel difference was 0.02716 out of 255 from image rasterization. No creative adjustment was made to resolve browser rendering noise.
- Read-only preview smoke checks returned 200 for `/`, `/build-your-home`, `/inclusions`, `/catalog/bc-duplex`, `/homes/langley`, `/plan-a-housing-project`, and `/warranty`. No lead forms or external notifications were submitted.
- After staging, `www.housedelivery.ca` still pointed to `dpl_88dZH2c9CaS2QThu3WEWxYmQDVhK`, with the same alias-update timestamp. The rollback point and old staged production build were retained.
- GitHub backup push was rejected before execution by automatic approval review. The user subsequently instructed: **Keep the branch local.** No GitHub push is authorized; keep `release/executive-experience` local.
- The user must personally approve both previews before any production promotion. This recovery does not authorize promotion.
