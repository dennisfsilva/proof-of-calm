# The design reference

Every main screen and state of the app and of the public pages, in the look the owner chose ("The strip"), in English
and European Portuguese, by day and by night. The owner approved it whole on 2026-12-27 (#932). It replaces the
prototype of December 2026, which the owner had refused on sight.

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

- It decides how a screen looks, what stands on it, in which order, and its words. Where a document says otherwise, the
  difference is a finding to settle, not a choice for a builder.
- It does not decide arithmetic, holding rules or storage: `packages/core`, `packages/content` and the ADRs do.
- Take values, words and proportions from it, never its code. It is a sketch: strings of HTML, amounts as whole cents in
  numbers, one global scope.
- The people and their records are invented. The prices are the real closes of `packages/data/prices` up to 14 December
  2026. The maker's name and address are blanks until the owner gives them.
- It cannot show a real keyboard, a closed tab, Android's Back gesture, a real file or real storage. Save has to stand
  above the keyboard, and the question before leaving with something typed has to cover all three ways out.
- Known rest: on a phone of 320 px, the chart and Holdings in Portuguese still move by a line or two when amounts are
  hidden; Plan and Backup leave empty space on a computer.

## Corrected on 2026-12-27, after the approval

The owner approved the screens as a whole. After that their words were read against the sources, the law and the word
lint, and by a reader for the voice. What changed is in the files here and in this list, and the owner approved it with
the pull request that brought it. The screens as they were approved first are in the history (#936). No screen changed
its order or its look, but for one shade.

**Because the old words were not exact**

| Where | Now | Why |
|---|---|---|
| Portugal's rule in one sentence | "In Portugal, a gain on crypto held for 365 days or more is not taxed, and a loss on it cannot be deducted." «Em Portugal, os ganhos com cripto guardada há 365 dias ou mais não pagam IRS, e as perdas também não se podem abater.» | "No longer count" could be read as good news |
| "Conditions and source" | Short paragraphs, each with its number in the law: both sides of the sale, and countries with an agreement on tax information as well; an untaxed sale is still declared; which tokens are outside the rule; what losing tax residence does; and the two things the articles do not say, about a wallet of one's own and about a swap | The text of the law (`docs/LEGAL.md` §4) |
| "What leaves this device" «O que sai deste dispositivo», on the landing page and on About; before, "What travels" | Three things: the question for the price of the coins, the internet address, and the counts of opened pages and of devices a day. Then a link to the privacy notice for the whole list | What is said about privacy has to be complete |
| The risk, in the foot and on About | "almost all its value", before "most of its value" | Ether lost 94 % in 2018, and the Portuguese already said «quase todo» |
| The day of the hard sample on the landing page | "6 December 2026: three years in, and a third under." «6 de dezembro de 2026: três anos a comprar, e tudo vale menos um terço do que custou.» | A figure from the past says its day |
| "Before you sell" on Pricing | "Which purchases a sale would take, and how old each one is. At first in Portugal only" «De que compras sairia uma venda, e a idade de cada uma. De início, só em Portugal». Its sample sells 0.01 BTC at Trade Republic, purchase by purchase, and ends with the rule and its conditions | The offer has a limit, and the first sample sold from a wallet the law does not mention |
| The year as a document, on Pricing | "What happened in one year, line by line". "Units that are only an estimate are left out." «O que aconteceu num ano, linha a linha». «As unidades que são só uma estimativa ficam de fora.» Its sample is called one | "Everything the record holds" was not true (ADR-0068 item 2) |
| A sale of more than there was | "Only 0.04158296 BTC was at Kraken on that day." «Nesse dia só havia 0,04158296 BTC na Kraken.» | It says what is wrong. With amounts hidden, the old sentence stays |
| A backup just made | "A minute well spent." «Um minuto bem empregue.» | "Everything is in it" was fine while the file was safe, and it may still lie on the same device |
| Before everything is deleted | After the date of the last backup, what came since: "One entry since." «Desde então, um movimento.» | No file brings that entry back |

**Because they could be misunderstood, or read as translated**

| Where | Now | Before |
|---|---|---|
| The date of a rule | "Turns 365 days old on …" | "Reaches 365 days on …" |
| Plan | "Next to turn 365 days old" «As próximas a fazer 365 dias»; "11 purchases younger than that" «11 compras com menos de 365 dias» | "Reaching 365 days", "still to reach it": a date is no goal |
| A birthday on Home | "Your purchase of 15 December 2025 turns one today." «A tua compra de 15 de dezembro de 2025 faz hoje um ano.» | "One of your purchases turns one today." |
| The buy day | «Se já compraste, adiciona a compra.» | «Já compraste? Adiciona a compra.» |
| A line of Transactions | «movimento» | «entrada», which reads as money coming in |
| A row of the record | «Compra de Bitcoin», «Venda de Ether», «Transferência» | «Compra Bitcoin», which with "tu" is an order to buy |
| A sale's purchases, in Portuguese | «sairia de 4 compras», «saem primeiro as compras mais antigas» | «usaria», «usa», which nobody says of a sale |
| Units past the rule's day, in Portuguese | «Com 365 dias ou mais» | «Há 365 dias ou mais», which also means "more than 365 days ago" |
| A month with no purchase | "No purchase this month. Everything else got a month older." «Um mês sem compras. Tudo o resto ficou um mês mais velho.» | "You bought nothing. That is a month too." |
| Plan without a day | "Not everyone needs one." «Nem toda a gente precisa de um.» | Nothing stood there |
| The calculator on the landing page | "In Portugal, the tax rule counts the days too." «Em Portugal, o IRS também conta os dias.» | Nothing said why an age matters |
| "It reads", on the landing page | "For now, the files you can export from Kraken and Trade Republic. The rest you type in: what you paid and the day are enough to begin." «Por agora, os ficheiros que a Kraken e a Trade Republic te deixam exportar. O resto escreves tu: para começar, basta o que pagaste e o dia.» | "Import reads the export files of Kraken and Trade Republic today. Anything else you type in, one purchase at a time." |
| What is free, on Pricing | "Every birthday and, in Portugal, the day each purchase turns 365 days old" «Todos os aniversários, e o dia em que cada compra faz 365 dias» | "The day each purchase reaches 365 days" |
| The questions on Pricing | «É justo perguntar»; «E se eu nunca comprar o Plus?»; «Dá para ter o registo em dois dispositivos?»; «o que foi escrito nunca fica bloqueado»; «Basta escrever uma quantidade para ver de que compras sairia, e a idade de cada uma.» | Stiffer lines with the same meaning |
| Birthdays for the calendar | "18 dates in the next twelve months, for 27 purchases" «18 datas nos próximos doze meses, para 27 compras» | "27 purchases on 18 days in the next twelve months" |
| Hide amounts | "Figures turn into bars, for when somebody looks over your shoulder." | "Figures become solid bars, for a look over your shoulder." |
| Home, under what is held | "The units only move when you do." every day | Only on a day below what was invested |
| About | «não compra nem vende por ti, e nunca te diz se o deves fazer»; «a exportação foi feita a pensar nele» | «não dá ordens»; «serve para lhe entregar» |
| The link to the public pages, in Settings and on About | "The website" «O site» | "The public page" «A página pública» |
| Where a file goes | «nos ficheiros descarregados» | «nas transferências», which are also the transfers between one's own places. A folder's name differs: on an iPhone it is «Descargas» |
| Single words in Portuguese | «27 compras guardadas»; «a idade em dias»; the column «Tipo»; «Se este dispositivo se perder ou o navegador for limpo»; «Começa pelas compras de que te lembras» | «em carteira»; «os dias em carteira»; «Entrada»; «Se perderes este dispositivo ou limpares o navegador»; «pelas que te lembras» |

**Two things for the hand and the eye.** The foot of every public page and About link Contact and Privacy (in this
mock-up both open About). The newest shade by day is `#d77f39` and was `#d88039`: 2.97 to 1 on white became 3 to 1,
which a picture needs.

## What the build has to take from elsewhere

| On the screen | The build takes | Why |
|---|---|---|
| "Before you sell" on Pricing | Nothing, until its legal read is clear: the page then names the document alone | ADR-0068 item 3 |
| "about €39" | One final price, from the day Plus can be bought | An offer names one price (`docs/LEGAL.md` §7) |
| "A sale takes the oldest purchases first", in Help, in the sale's form and on the page of a past sale | The order from the country's profile, with its source a tap away | True for Portugal and Germany. Spain and Ireland count over all places together, Italy takes the newest first, and in the US the person chooses |
| Help, opened from the foot of a public page | The foot of the public pages | Contact and Privacy are one step away on every public page (`docs/LEGAL.md` §5) |
| €5,576.20 on every English screen | The way the person's country writes numbers | ADR-0023 |

Not drawn here, and needed: the date of the close when it is older than the day before; the credit of the prices beside
a chart (`packages/data/DATA-LICENSE.md`, Credit); a hidden chart label and table when amounts are hidden; the consent
and the link to the privacy notice under the email field, without which the page opens without the field; the legal
notice with everything `docs/LEGAL.md` §5 asks for; the mark on a German date of a purchase from 2027 on; one sentence
for a country that gives long holding no tax benefit (ADR-0011); the text of an event in the calendar file, with the
rule in reach where the event is a 365th day; what the landing page says while there is no app to open yet; the pages of
the calculator, the checklist and the guide; and the first screen for a device that suggests no country.

## Change it

The strip's drawing and the striped mark are settled. Any other change of look, order or words is shown to the owner
rendered before a document records it, and then changes here and in the document that owns it in one pull request.
