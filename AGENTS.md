# AGENTS.md

Repository guidelines for VectorLab (Astro 7 + React 19 + TypeScript + Mafs + GSAP).

## Environment & Commands

- Node.js `>= 22.23.4` (CI uses Node `24`) and `pnpm@10.18.1` (`packageManager` pinned in `package.json`).
- Always use local scripts, never global `tsc` or `npx -y ...@latest`.
- Primary commands:
  - `pnpm dev`: start local dev server
  - `pnpm build`: build static output into `dist/`
  - `pnpm check`: run `astro check && tsc --noEmit`
  - `pnpm lint`: run ESLint (Astro, TypeScript, React Hooks, JSX A11y, custom route rules)
  - `pnpm format:check`: check formatting with Prettier
  - `pnpm verify:dist`: verify declared course routes, `BASE_PATH` prefixes, broken links, and `dist/` size budget
  - `pnpm verify`: run `format:check`, `lint`, `check`, `build`, and `verify:dist`

## Architecture & Conventions

- Active layout and theme system: `src/layouts/PorcelainShell.astro`, `src/styles/porcelain.css`, and `src/styles/studio.css` using `--pl-*` design tokens. Do not reintroduce `--vc-*` tokens or hardcoded hex colors in component styles.
- **Internal URLs**: Never hardcode root-relative paths (`href="/..."`, `window.location.href = '/...'`, `backHref="/..."`). Always wrap internal paths with `withBase()` from `@/lib/url` so GitHub Pages subpath deployments work cleanly.
- **Course Registry**: Keep `src/data/courses.ts` and `src/pages/**` in sync; `scripts/verify-dist.mjs` enforces this on every build.
- **Trailing Slashes**: `astro.config.mjs` sets `trailingSlash: 'always'`; all course and lesson routes must end with `/`.
- **On-Demand Heavy Assets**: Do not globally import KaTeX CSS/fonts in `PorcelainShell.astro`. Import math/font assets only on pages that actually render them.
- **Scene Modules**: Keep new interactive scenes modular (target `< 500` lines per file) by separating scenario data, pure geometry/helpers, SVG views, and studio containers.
- **SVG & Motion Hygiene**:
  - Type `pathId` against `keyof typeof PATHS` and reference `#path-<id>` directly; never duplicate hidden alias `<path>` elements.
  - Respect `prefers-reduced-motion: reduce` in all GSAP/CSS animations.
  - Keep `react-hooks/exhaustive-deps` clean; use refs only when intentionally avoiding timeline resets (e.g., live playback speed changes).
- **Accessibility**: Interactive SVG elements (`<g role="button">`) must include `tabIndex={0}`, descriptive `aria-label`, and `Enter`/`Space` keyboard handling.

## CI & Deployment

- `.github/workflows/pages.yml` runs `format:check`, `lint`, `check`, `build`, and `verify:dist` on PRs (with `BASE_PATH=/preview` to catch missing `withBase()` calls) and deploys to GitHub Pages on pushes to `main`.
- Top-level workflow permissions stay `contents: read`; only the `deploy` job requests `pages: write` and `id-token: write`.
