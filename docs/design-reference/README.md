# The design reference

Every main screen and state of the app and of the public pages, in the look the owner chose ("The strip"), in
English and European Portuguese, by day and by night. The owner approved it whole on 2026-12-27 (#932). It replaces
the prototype of December 2026, which the owner had refused on sight.

It is a working mock-up and not part of the product: nothing imports it and no build reads it.

## Open it

Open `index.html` in a browser. There is no server and no build step. The address picks the screen and the state:

    index.html#home?person=steady&day=ordinary&lang=en
    index.html#purchase/p1?person=long&lang=pt&theme=dark

| Part | Values |
|---|---|
| Screen, public pages | `landing`, `pricing` |
| Screen, first visit | `first`, `install` |
| Screen, the record | `home`, `chart`, `marks` (what the colours say), `holdings`, `coin/BTC`, `purchase/p1`, `transactions`, `entry/s1`, `month`, `year` |
| Screen, forms | `add`, `sale`, `transfer`, `edit/p1`, `plan`, `planedit`, `calendar` |
| Screen, keeping | `import`, `export`, `backup`, `restore`, `move`, `settings`, `help`, `about`, `keys` |
| `person` | `none` (an empty record), `new` (a week in), `steady` (three years), `long` (eleven years), `many` (over a thousand purchases) |
| `day` | `ordinary`, `birthday` (a purchase turns a year, and it is the buy day), `down` (a day well down) |
| `country` | `pt`, `ie` (a country without a holding rule) |
| `lang`, `theme` | `en`, `pt`; `auto`, `light`, `dark` |
| `hide=1`, `sample=1` | amounts hidden; the record marked as sample data |
| `device` | `other`, `iphone` (Safari, not installed), `installed` |

A picture of one screen, from the repository's root with an absolute file address:

    pnpm --filter @proofofcalm/web exec playwright screenshot --viewport-size "390,844" "file:///<repository>/docs/design-reference/index.html#home?person=steady&lang=en" <absolute png path>

## Read it

| File | What it holds |
|---|---|
| `css/tokens.css` | The twelve shades of time held by day and by night, ink, ground, type, spacing, buttons and links |
| `css/frame.css`, `parts.css`, `screens.css`, `landing.css`, `more.css` | The frame, the shared pieces, the screens, the public pages |
| `js/strip.js`, `js/chart.js` | The strip and the one chart |
| `js/parts.js` | The sentence that says where one stands, rows, dates, the first weeks' calendar, hiding amounts |
| `js/home.js`, `screens.js`, `more.js`, `back.js` | Home; first visit, Holdings, a purchase, the chart; a coin, an entry, Transactions, Plan, Settings, Help, About; the month and the year |
| `js/add.js`, `js/forms.js` | Add purchase; the frame every form shares, sale, transfer, edit, plan, calendar |
| `js/keep.js` | Import with its review, export, backup, restore, another device, install first |
| `js/landing.js`, `js/public.js` | The landing page; pricing |
| `kit/words.js` | The words several screens share, in both languages. A screen's own words stand in its file as `c.t(English, Portuguese)` |
| `kit/app.js`, `core.js`, `charts.js`, `data.js` | State and address, a small engine, chart geometry, the invented records |

## What it is good for, and what not

- It decides how a screen looks, what stands on it, in which order, and its words. Where a document says otherwise,
  the difference is a finding to settle, not a choice for a builder.
- It does not decide arithmetic, holding rules or storage: `packages/core`, `packages/content` and the ADRs do.
- Take values, words and proportions from it, never its code. It is a sketch: strings of HTML, amounts as whole
  cents in numbers, one global scope.
- The people and their records are invented. The prices are the real closes of `packages/data/prices` up to
  14 December 2026. The maker's name and address are blanks until the owner gives them.
- It cannot show a real keyboard, a closed tab, Android's Back gesture, a real file or real storage. Save has to
  stand above the keyboard, and the question before leaving with something typed has to cover all three ways out.
- Known rest: on a phone of 320 px, four Portuguese screens still move by a line or two when amounts are hidden; Plan
  and Backup leave empty space on a computer.

## Change it

The strip's drawing and the striped mark are settled. Any other change of look, order or words is shown to the owner
rendered before a document records it, and then changes here and in the document that owns it in one pull request.
