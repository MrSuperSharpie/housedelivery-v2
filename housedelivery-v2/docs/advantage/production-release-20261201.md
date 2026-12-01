# Approved Advantage production release — 2026-12-01

## Rollback point recorded before release

- Project: `prj_sAbWmbKd31KAkSvkugVp2udEPK49` (`housedelivery-v2`).
- Team: `team_a4BOcAiKXJr7KqOHfqPLvAIP`.
- Production domain: `www.housedelivery.ca`.
- Deployment: `dpl_3W1HvQ83BH9BXeKG9RV23sHj3Lgu`.
- Immutable URL: https://housedelivery-v2-7o5xvglib-edavis-animalmarkets-projects.vercel.app
- Alias updatedAt: `1795654912471`.
- Recovery command, only if needed and authorized: `vercel rollback dpl_3W1HvQ83BH9BXeKG9RV23sHj3Lgu --scope edavis-animalmarkets-projects`.

## Verified source baseline

The live CLI deployment has no Git SHA metadata. Its complete source manifest was compared against `96e2b38b9a4bcaf88d13b3a97b830cbfe57564f9`: all 2,660 non-generated uploaded files match byte for byte. The sole uploaded difference is Next.js-generated `next-env.d.ts` (`.next/types/routes.d.ts` in the build versus `.next/dev/types/routes.d.ts` in Git). The app `.gitignore` is intentionally not uploaded.

The release branch starts from this verified production source. Only `src/app/advantage/`, `src/lib/advantage/`, and `public/advantage/` are imported byte for byte from approved commit `e61437669043c8a72c166dd26dd9ac608191e54a` on `advantage-final-refinements`. This release record is the only additional documentation.

## Publication constraints

- Publish `/advantage` without sign-in on the production custom domain.
- Keep `noindex, nofollow` in both the HTML and the route's `X-Robots-Tag` response header.
- Do not add navigation or sitemap links.
- Preserve every existing route, asset, application feature and the Executive Experience.
- Preserve all existing branches, worktrees and previews.
- Stage using production environment variables with domain assignment disabled; verify that exact build before promotion.
- Stop on any regression or conflict.

## Approved-preview verification completed

The outstanding closing-animation checks passed independently at 1440px and 390px: initial, partial and complete tracing; reduced-motion completion; no-JavaScript fully drawn fallback; exact approved workforce copy. The approved preview remains intact.

## Release-branch validation before staging

- Full production application build and TypeScript validation passed.
- ESLint passed.
- Existing regression suite: 566 passed, zero failed.
- Approved Advantage route, HTML, CSS, JavaScript and all assets match `e614376` exactly.
- No existing application source, navigation, Executive source or asset was modified.
