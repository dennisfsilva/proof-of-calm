---
paths:
  - "**/packages/ui/**"
tier: 1
security: false
proof: story tests with axe at 360 and 1280 px, light and dark
docs:
  - path: docs/BRAND.md
    sections: §4 (the identity); §5 (the strip); §6 (how delight is rationed)
  - path: docs/design-reference/README.md
  - path: docs/DESIGN.md
    sections: §3 to §5 for the tokens and type as built; §6 to §8 for spacing, layout and the component inventory; §10 for the checks
  - path: docs/UX.md
    sections: §7 (the pictures); §9 (the keys); §10 (a finger, a mouse and a screen reader)
  - path: docs/ADR/0022-charts.md
  - path: docs/ADR/0066-time-kept-the-strip-and-the-voice.md
  - path: docs/ADR/0073-an-age-and-no-birthday.md
  - path: docs/ADR/0071-new-app-beside-the-planner.md
    sections: item 3 (the approved look by default, the planner's frozen in one block)
  - path: docs/ADR/0043-class-names-joined-not-merged.md
  - path: docs/ADR/0045-host-vite-spa.md
    sections: §14 (the toast)
---

# packages/ui

Tokens, components and charts. The look is decided in `docs/BRAND.md` and drawn in the approved
reference (`docs/design-reference/README.md`). `packages/ui/src/styles` holds every colour, type size,
spacing step and radius (`tokens.css`, and `planner.css` for the planner); `docs/DESIGN.md` says what
each is for. A component carries none of them as literals. Until the planner leaves there are two
looks: the approved one by default, the planner's under `data-look="planner"`.

Rules and the tool that checks each:

- Tokens only: no hex colours, px font sizes, font families or removed outlines outside
  `packages/ui/src/styles` (`pnpm lint:styles`, part of `pnpm lint`). Light and dark come from the
  tokens on `data-theme`; never branch on the theme in a component.
- `cn` joins class names without merging (ADR-0043): give each element one utility per property.
  The story tests and the e2e matrix fail on a conflicting pair.
- Every component in `src/components/*.tsx` has a sibling `*.stories.tsx`, and every story passes
  axe at 360 and 1280 px in light and dark (`pnpm storybook:test`; the components-have-stories test
  in `pnpm test`).
- Touch targets 44 px, visible focus, `prefers-reduced-motion` respected, no horizontal scroll at
  360 px (`docs/DESIGN.md` §6; the e2e matrix and the story tests check them).
- shadcn sources are copied from the CLI's dry run and restyled on the tokens (the command is in
  `CLAUDE.md`); `packages/ui` imports `packages/core` types only, never `packages/app` or content
  (dependency-cruiser, `pnpm lint:deps`).
- Colour says how long something has been held, and nothing else: no colour for a coin, a gain or a
  loss (ADR-0066). Every picture can be read without it (reviewed; the contrast test on the tokens).
- `packages/core` turns a record into stripes, bands and days (ADR-0022); where they stand in pixels
  is a pure function in `packages/ui/src/lib`, and the component only draws. The public site draws
  the same pictures without React and without a `style` attribute, so server markup carries neither
  a measured width nor one (`packages/ui/src/lib/server-html.test.tsx`).
- A shared component that needs more than other tokens for the new look becomes a new file; the old
  one stays for the planner and leaves with it (ADR-0071 item 3).

Empirical gate (named in the PR's Proof section): `pnpm storybook:test` green on the changed stories;
a screen-level change also shows the two evaluator projects from `.claude/crew.json`.

Escape hatch: a token the design system lacks is added to `docs/DESIGN.md` and
`packages/ui/src/styles/tokens.css` in the same PR, never as a literal in the component.

Review: tier 1 (one reviewer).
