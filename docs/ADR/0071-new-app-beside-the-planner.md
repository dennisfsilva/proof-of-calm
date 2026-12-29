# ADR-0071: The new app is built beside the planner and takes its place in one switch

Status: Accepted; superseded in part by ADR-0073 (where the site's button leads until the app opens) · Date: 2026-12-27 · Deciders: the re-plan's session, on the owner's instruction to plan M4 and M5 again (#932) · Supersedes in part ADR-0045 (one document for every app route) and ADR-0033 (the address an installed app opens on)

## Context

- What runs is M2's planner (`/today`, `/log`, `/plan` and four more) and M3's record page. Both are out of search and
  shared with nobody. The approved app (ADR-0066, ADR-0067) has none of their screens, addresses or colours. The
  engine, the storage and the machinery of the public pages carry over.
- 364 of the 424 committed pictures show the planner. A change of one shared colour makes all of them stale, for
  screens that are gone by April.
- The planner's root is a plan: about 70 files read the country, the currency, the coins or the rule from it. A record
  that may have no plan is a new stored shape (ADR-0072).
- Today's script budget has a few hundred bytes left (`docs/ENGINEERING.md` §4), so one entry cannot carry two apps.
- The public site opens about a month before the app (ADR-0070). In that month the planner is what a stray visitor
  would meet.
- Nobody knows whether a device other than the owner's holds a record. The plan assumes that one does.

## Options considered

1. **Change the planner screen by screen.** For weeks the app is half one product and half the other, the stored shape
   has to change first, under the old screens, and every screen's pictures are made and read more than once.
2. **A long branch, merged at the end.** Nothing is integrated, measured or seen in production before the last week.
3. **Take the planner down when the site opens.** The least work, and whoever keeps a record in it cannot open it for a
   month.
4. **A second host or a second project.** Headers, worker, UK rule and checks twice, and another origin cannot read
   what a device has stored under this one.
5. **Beside the planner, in the same host, at an address of its own, until it is whole.** Chosen.

## Decision

1. **The address is `/app`** from the first day and for good: Home is `/app`, everything else stands under it
   (`docs/UX.md` §1). The planner keeps its addresses until the switch.
2. **Each app has its own document**, its own entry, scripts, font preload and budget. The new one is `app.html`, the
   file the host already serves at `/app`; the planner's becomes `planner.html`. Neither loads a module from the other's
   folders, and a test proves it: as built, the chunk rule puts everything that two documents import into one file
   (`packages/config/vite/chunk-groups.ts`), so it changes, or each document is built by itself. Origin, service worker,
   headers, UK rule and API function are shared, and the worker answers each app's addresses with that app's document.
   The new site's pages take their stylesheet and fonts from the new one; M3's take the planner's until they leave.
3. **The approved look is the default** in `packages/ui`: for the new app, the public site and Storybook. The planner's
   look, M3's pages included, is kept as it is in one block that only its documents and stories switch on
   (`data-look="planner"`). A shared component that needs more than other tokens becomes a new file, and the old file
   leaves with the planner.
4. **New folders.** The new app's features are folders in `packages/app/src/features` whose names none of the planner's
   nine has. Neither side imports the other, and the dependency rule says so. Both use `packages/core`,
   `packages/content` and `packages/app/src/lib`.
5. **The planner is frozen until the switch**: reachable, out of search, linked from no new page and installed by none.
   Only a defect that can lose or change a record is mended there. Its browser tests stay as the proof that it still
   works. Its pictures prove the same until the renderer is next raised, and are deleted then: rendering and reading 364
   pictures again for a few weeks proves nothing that the tests do not.
6. **On trial, the new app stores its data apart**, in a database of its own name. So it writes the new record from its
   first day and cannot touch what the planner keeps. Its frame says that it is a trial as long as it is one.
7. **The switch is three deployments**, each in production and looked at before the next one merges:
   1. **The record.** `/app` opens the real database and reads every shape ever written there. The planner still
      stands at its addresses; over a record that `/app` has saved it shows the screen it has for data from a newer
      version, and touches nothing. That holds only while its store keeps row versions of its own, for reading as for
      writing (plans 4, entries 4; its backup reader 6): both apps share that code, and a build that takes the new row
      for one of its own sets it aside as damaged.
   2. **The addresses.** The planner's addresses lead to their counterparts under `/app`. This happens on the device, so
      that an installed app that opens `/today` without a connection arrives as well, once the new version has taken
      over on that device. Until then the old worker answers with the build it came with: the planner at the planner's
      addresses and, if it is older than the two documents, at `/app` too. The manifest starts at
      `/app`; its `id` stays `/today`, because that is how an installed app is known.
   3. **The planner goes**: its code, words, content and tests.

   **The opening comes after these and is none of them.** The site's buttons lead to `/app` once the app has been checked
   and audited, by a pull request of its own that only the owner merges.
8. **Going back** means promoting the deployment before. From the second on, that one reads all that the new app has
   written.

## Consequences

- `docs/RELEASE.md` asks that a reader of a new stored shape is in production one release before anything writes it.
  Here both reach the real database with the first deployment, while nobody is led to `/app`. The rule is kept for
  everyone who is: the second deployment leads people there, and the one before it already reads what they write.
- If the app is not ready on 1 April, the opening waits and nothing has to be undone: the site's buttons still lead to
  the calculator.
- For about ten weeks the host builds two apps, and the worker of an installed planner is larger. The people it reaches
  are the owner and whoever found the page by themselves.
- The icons, the link's picture and the manifest are single files, so the planner carries the new mark as soon as it
  is made.
- What somebody types during the trial stays in the trial. Only a backup saved before the first deployment carries it
  over, because after it no screen opens the trial's database. The owner is told in time; the third deployment deletes
  that database.
- The new look's pictures are committed twice in all: the site's before it opens, the app's before it opens. Until
  then a pull request shows its screens, and the evaluator reads them.
- `apps/mobile` follows with the second deployment. No store app is published (ADR-0070 item 4).

## Disagreement

The notes for the re-plan (#932, 2026-12-27) had one pull request change all tokens and every picture rendered again
once. That was written before the pictures were counted by app. The aim, no picture read twice, is kept.

## Readings recorded on 2026-12-29

- Item 2, as built: each document is built by itself, in a Vite pass of its own (`apps/web/scripts/build.ts`), and
  `tools/size/documents.ts` is the test that neither loads a module of the other. The worker holds both documents, so
  an installed planner downloads about 74 kB more, once (measured as sent: the page, its stylesheet and its two
  typefaces).
- Item 4: the dependency rule between the two apps' folders comes with the new app's first folder (#883).
