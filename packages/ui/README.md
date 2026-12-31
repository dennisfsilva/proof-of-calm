# @proofofcalm/ui

Design tokens (the single source of colour, type, spacing, radius and motion), the Tailwind theme made
from them, restyled shadcn components on Base UI, our own toast (ADR-0045 §14), the chart primitives
and Storybook. Specification: `docs/DESIGN.md`. Domain-agnostic: from `@proofofcalm/core` it imports
types only (the dependency rule enforces it), and it holds no copy: every label is a prop.

- `src/styles/`: `tokens.css` (the approved look, the default, and what both looks share), `planner.css` (the
  planner's look over it, for a document or a story that asks for it; it leaves with the planner: ADR-0071 item 3),
  `planner-sources.css` (the files of this package that the planner's stylesheet reads, imported by its hosts
  beside `globals.css`; it leaves with the planner too), `approved-sources.css` (those that the planner alone draws
  with, which the approved look's stylesheet leaves out; it leaves with the planner as well),
  `theme.css` (Tailwind and shadcn names), `globals.css` (what a host imports), `fonts.css` (the planner's two
  families; the hosts and Storybook import it), `faces.css` (the approved look's two; the new app's document and
  Storybook import it). The only place colours, sizes and families may be written. A document asks for the
  planner's look with `data-look="planner"` on `<html>`, a story with `parameters: { look: 'planner' }`
  (`packages/ui/.storybook/shared.ts`); every story of `packages/app` has it from its preview.
- `src/foundations/`: the stories of the approved look's shades, type steps and spacing steps.
- `src/fonts/`: the self-hosted subsets and how they were made.
- `src/components/`, `src/charts/`, `src/lib/`: the components (the approved look's beside the planner's;
  `docs/DESIGN.md` §8 says which are whose), the SVG charts and their helpers, each with stories beside it,
  and a stateful component with its component test (Testing Library in jsdom, chosen per file); `test/`: the
  approved look's contrast and base layer, the contrast and palette tests over `planner.css`, the test that
  holds the planner's look to what it was, the test that holds `planner-sources.css` and `approved-sources.css`
  to the files the stories of each look import, and the test that keeps the Storybook configuration in the typecheck.
- Links render through the `link` component the app passes (its navigation adapter); nothing here
  imports a router. `src/lib/server-html.test.tsx` renders the components on the server and fails on
  any style attribute, which the CSP would block (`docs/SECURITY.md` §4).

Commands, from the repository root: `pnpm storybook`, `pnpm storybook:test` (every story in Chromium at
360 and 1280 px, light and dark, with axe), `pnpm storybook:build`, and `pnpm test` for the unit and
component tests.
