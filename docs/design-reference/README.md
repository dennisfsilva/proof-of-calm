# The design reference

Every main screen and state of the app and of the public pages, in the look the owner chose ("The strip"), in English
and European Portuguese, by day and by night. The owner approved it whole on 2026-12-27 (#932). It replaces the
prototype of December 2026, which the owner had refused on sight. What was drawn on 28 December 2026 was approved on
the 29th: "Drawn on 28 December 2026, for the site", below. What changed on 29 December follows from the owner's choices
and has two sections of its own.

It is a working mock-up and not part of the product: nothing imports it and no build reads it.

## Open it

Open `index.html` in a browser. There is no server and no build step. The address picks the screen and the state:

    index.html#home?person=steady&day=ordinary&lang=en
    index.html#purchase/p1?person=long&lang=pt&theme=dark

| Part | Values |
|---|---|
| Screen, public pages | `landing`, `pricing` |
| Screen, the two tools of the site | `keep` (what to keep), `guide`, `answer/yes` and `answer/no` (after the question under the tools, in Portuguese only) |
| Screen, the legal pages | `terms`, `privacy`, `risk`, `cookies`, `contact` |
| Screen, pages nobody looks for | `uk` (shown in the United Kingdom), `offline`, `notfound` |
| Screen, the brand | `icons` (the mark in one colour, and cut to a shape), `share` (the picture a link shows), `strip` (a stripe at each age) |
| Screen, first visit | `first`, `install` |
| Screen, the record | `home`, `chart`, `marks` (what the colours say), `holdings`, `coin/BTC`, `purchase/p1`, `transactions`, `entry/s1`, `month`, `year` |
| Screen, forms | `add`, `sale`, `transfer`, `edit/p1`, `plan`, `planedit`, `calendar` |
| Screen, keeping | `import`, `export`, `backup`, `restore`, `move`, `settings`, `help`, `about`, `keys` |
| `person` | `none` (an empty record), `new` (a week in), `steady` (three years), `monthly` (on the 15th of every month, for almost four years), `long` (eleven years), `many` (over a thousand purchases) |
| `day` | `ordinary`, `birthday` (a purchase gets a year older, and it is the buy day), `down` (a day well down), `down2` (a second one, 21 November 2026, for the landing page) |
| `app` | `open` (from 1 April 2027), `soon` (from the day the site opens, 28 February at the latest, to 31 March 2027: the site is open and the app is not). It changes `landing`, `pricing`, `help`, `about` and the pages of the site |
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
| `css/site.css` | The frame of every other page of the site, and the type of long text |
| `css/tools.css`, `legal.css`, `brand.css` | The two tools; the legal pages and the pages nobody looks for; the brand's pictures |
| `js/strip.js`, `js/chart.js` | The strip and the one chart |
| `js/parts.js` | The sentence that says where one stands, rows, dates, the first weeks' calendar, hiding amounts |
| `js/home.js`, `screens.js`, `more.js`, `back.js` | Home; first visit, Holdings, a purchase, the chart; a coin, an entry, Transactions, Plan, Settings, Help, About; the month and the year |
| `js/add.js`, `js/forms.js` | Add purchase; the frame every form shares, sale, transfer, edit, plan, calendar |
| `js/keep.js` | Import with its review, export, backup, restore, another device, install first |
| `js/landing.js`, `js/public.js` | The landing page; pricing, the foot, the frame of the other pages (`sitePageHTML`) and what stands while there is no app |
| `js/tools.js`, `js/legal.js`, `js/brand.js` | What to keep, the guide, the question and its answers; the legal pages, the United Kingdom, offline, not found; the brand's pictures |
| `kit/legal-words.js` | The words of the legal pages, in both languages |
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
| The buy day | «Se já compraste, adiciona a compra.» | «Já compraste? Adiciona a compra.» |
| A line of Transactions | «movimento» | «entrada», which reads as money coming in |
| A row of the record | «Compra de Bitcoin», «Venda de Ether», «Transferência» | «Compra Bitcoin», which with "tu" is an order to buy |
| A sale's purchases, in Portuguese | «sairia de 4 compras», «saem primeiro as compras mais antigas» | «usaria», «usa», which nobody says of a sale |
| Units past the rule's day, in Portuguese | «Com 365 dias ou mais» | «Há 365 dias ou mais», which also means "more than 365 days ago" |
| A month with no purchase | "No purchase this month. Everything else got a month older." «Um mês sem compras. Tudo o resto ficou um mês mais velho.» | "You bought nothing. That is a month too." |
| Plan without a day | "Not everyone needs one." «Nem toda a gente precisa de um.» | Nothing stood there |
| The field for one date, on the landing page | "In Portugal, the tax rule counts the days too." «Em Portugal, o IRS também conta os dias.» | Nothing said why an age matters |
| "It reads", on the landing page | "For now, the files you can export from Kraken and Trade Republic. The rest you type in: what you paid and the day are enough to begin." «Por agora, os ficheiros que a Kraken e a Trade Republic te deixam exportar. O resto escreves tu: para começar, basta o que pagaste e o dia.» | "Import reads the export files of Kraken and Trade Republic today. Anything else you type in, one purchase at a time." |
| The questions on Pricing | «É justo perguntar»; «E se eu nunca comprar o Plus?»; «Dá para ter o registo em dois dispositivos?»; «o que foi escrito nunca fica bloqueado»; «Basta escrever uma quantidade para ver de que compras sairia, e a idade de cada uma.» | Stiffer lines with the same meaning |
| Hide amounts | "Figures turn into bars, for when somebody looks over your shoulder." | "Figures become solid bars, for a look over your shoulder." |
| Home, under what is held | "The units only move when you do." every day | Only on a day below what was invested |
| About | «não compra nem vende por ti, e nunca te diz se o deves fazer»; «a exportação foi feita a pensar nele» | «não dá ordens»; «serve para lhe entregar» |
| The link to the public pages, in Settings and on About | "The website" «O site» | "The public page" «A página pública» |
| Where a file goes | «nos ficheiros descarregados» | «nas transferências», which are also the transfers between one's own places. A folder's name differs: on an iPhone it is «Descargas» |
| Single words in Portuguese | «27 compras guardadas»; «a idade em dias»; the column «Tipo»; «Se este dispositivo se perder ou o navegador for limpo»; «Começa pelas compras de que te lembras» | «em carteira»; «os dias em carteira»; «Entrada»; «Se perderes este dispositivo ou limpares o navegador»; «pelas que te lembras» |

**Two things for the hand and the eye.** The foot of every public page and About link Contact and Privacy. The newest shade by day is `#d77f39` and was `#d88039`: 2.97 to 1 on white became 3 to 1,
which a picture needs.

## Changed on 29 December 2026: an age, and no birthday

The owner asked what birthdays mean for somebody who buys on the same day of every month, saw Home, Plan and the landing
page drawn both ways, and chose the age without the days (ADR-0073). The other screens follow from that choice; the
owner's yes to the pull request that brings them is the yes to them. The sample `person=monthly` shows the case. Four
rows of the list above went: three spoke of birthdays, and one of a list of dates that Plan no longer has. No shade and
no notch changed, and every yearly line is still there.

| Where | Now | Before |
|---|---|---|
| Landing page, the headline, and the picture a link shows | "Your crypto, purchase by purchase." «A tua cripto, compra a compra.» It takes three lines on a phone. There the stripes give up 20 to 57 px of their height and may now be 120 px at their least (before: 140), so that the motto still ends on a first screen of 360 × 780 px. On a computer it stays on two lines, and for that its type is smaller in windows up to 1535 px (in Portuguese 1433): at 1280 px it is 62 px in English and 79 in Portuguese; before, 84 and 96. From 900 to 1010 px (in Portuguese 946) it takes three there too | "Every purchase has a birthday." «Cada compra faz anos.» |
| Landing page, above the strip | "Each stripe is one purchase, a shade deeper for every year held." «Cada risca é uma compra e escurece um tom a cada ano que passa.» | "… on every birthday", «… a cada aniversário» |
| Landing page, the button until the app opens | "See a sample" «Ver um exemplo», which leads down to "See it on a hard day" | "See when yours is" «Ver quando a tua faz anos», which led to the one date |
| Landing page, the answer to one date | The age and, for Portugal, the 365th day | The next birthday as well |
| Home, under the strip, every day | "The oldest purchase is 2 years, 11 months old. 15 of the 27 are at least a year old." «A compra mais antiga tem 2 anos e 11 meses. 15 das 27 já fizeram um ano.» The second half stands only when more than one, and not all, are at least a year old | Only on a birthday: "Your purchase of 15 December 2025 turns one today." |
| The same with one purchase, and on the day it was bought | "Your purchase is 7 days old." «A tua compra tem 7 dias.»; "Your purchase is from today." «A tua compra é de hoje.»; for several, "All of them are from today." «São todas de hoje.» | Nothing stood there |
| Home, the dates | "Next buy day" «Próximo dia de compra», for somebody who has a plan | "Next dates", the next birthday among them |
| Home, the strip | On the day a purchase is a year older, nothing moves | On a birthday the stripe took its next shade in front of the person |
| Plan, where there is a rule | "365 days" «365 dias»: "Purchases held 365 days or more", "15 of 27"; "Next to turn 365 days old" (it names the 365 days again, because the buy day above it often has the same date), its date; the rule under them. «Compras com 365 dias ou mais», «15 de 27»; «A próxima a fazê-los». That date stands only while a purchase is younger than 365 days | "Birthdays ahead" and "Next to turn 365 days old", two lists of dates |
| A purchase's page, on the day itself | As on any other day: "Bitcoin, held for" «Bitcoin, contigo há», and the date in its line | "Bitcoin. Held one year today." «Bitcoin. Faz hoje um ano.»; "today" «hoje» in its line |
| A purchase's page, the list | "Year by year" «Ano a ano», over the values "value that day" «valor à data» | "On its birthdays" «Nos aniversários»; "it was worth" «valia» |
| The note for a 29 February in between | "A day before a full year: …" «Um dia antes de fazer um ano: …» | "A day before its first birthday: …" |
| A month | What was bought and sold, the strip, the figures, and under the strip "27 purchases held on 30 November 2026. The oldest was 2 years, 10 months old." «A 30 de novembro de 2026 tinhas 27 compras. A mais antiga tinha 2 anos e 10 meses.»; one new purchase "stands taller", «A nova está mais alta.» | The birthdays of the month and of the next as well, and no age; «27 compras contigo a 30 de novembro de 2026.»; "The new ones", «As novas», for one too |
| A year | "Nine purchases turned a year old in 2026." «Em 2026, nove compras fizeram um ano.»; in the first year, "None of them is a year old yet." «Ainda nenhuma fez um ano.» | The birthdays of the year, and how many of them were a first one |
| A year with no purchase, in Portuguese | «Um ano sem compras novas. As que já tinhas ficaram um ano mais velhas.» | «Um ano sem compras é um ano em que as outras fizeram anos.» |
| Add to calendar | The buy day and, in Portugal, the day each purchase turns 365 days old, which is ticked at first only when there is no buy day. With neither: "No dates to add for now." «Por agora, não há datas para o calendário.», and the button "Set a buy day" «Escolher um dia de compra». An empty record in Portugal keeps its old sentence | The birthdays of the next twelve months as well |
| Help, why the stripes get darker | "A purchase takes a deeper shade for every year you hold it, up to eleven." «Uma compra escurece um tom a cada ano que passa, até aos onze.» | "… on every birthday, up to eleven years." «… em cada aniversário, até aos onze anos.» |
| "What the colours say" «O que dizem as cores» | "… and a shade deeper for every year held." «… Quanto mais pagaste, mais larga é. A cada ano que passa, escurece um tom.» | "… and a shade deeper on every birthday." «… e um tom mais escura a cada aniversário.» |
| Pricing, what is free | "In Portugal, the day each purchase turns 365 days old" «Em Portugal, o dia em que cada compra faz 365 dias»; in a country without a rule, "A plan with your own buy day" «Um plano com dia de compra à escolha» | "Every birthday and, in Portugal, …"; "Every birthday, and your own buy day" |
| The row of stripes by age (`#strip`) | "A shade deeper." «Já escureceu um tom.», "Two shades deeper." «Já escureceu dois tons.» | "Held one year today." «Faz hoje um ano.» |
| Terms, what the app shows | It ends with how long each purchase has been held | "… and the day it turns a year older" |

## Decided later on 29 December 2026: the button in April, and no calculator

The owner answered the two questions that were still open: what the button says in Portuguese from 1 April (ADR-0073, its
corrections), and whether the 365-day calculator gets a page of its own (ADR-0074). The other lines follow from those two
answers; the owner's yes to the pull request that brings them is the yes to them.

| Where | Now | Before |
|---|---|---|
| Landing page and Pricing, the button from the opening | «Registar a primeira compra». In English it stays "Start your record" | «Começar o registo» |
| The calculator: its page, the picture its link showed and its calendar file with the 365th day | Gone. The landing page keeps "Try it with one date", and the guide says how the days are counted | Drawn on 28 December |
| Landing page, before the opening | Under the answer to one date stands no further line. "What already works" has two entries | A line that led to the calculator; three entries |
| What to keep, its last line | "What is taxed and what is declared is in the guide to tax in Portugal." «O que paga IRS e o que se declara está no guia do IRS.» | It named the calculator and the guide |
| The guide, after its two dates worked out | "For any other purchase, type its date on the front page." «Para qualquer outra compra, basta escrever a data na página inicial.» The link leads to the field | "For any other day, there is the 365-day calculator." «Para qualquer outro dia, há a calculadora dos 365 dias.» |
| The guide, its last line | "Before the tax return: what to keep from each exchange." «Antes da declaração: o que guardar de cada corretora.» | It named the calculator as well |
| Terms, before the opening | "Until it opens, the site has a list of what to keep, a guide to tax in Portugal, and these pages." «Enquanto não abre, o site tem uma lista do que guardar, um guia do IRS e estas páginas.» | "… a calculator, …", «… uma calculadora, …» |
| Privacy, what stays on the device | "The date you type on the front page is used inside the page and is not sent." «A data que se escreve na página inicial é usada dentro da própria página e não é enviada.» | "What you type into the calculator is worked out inside the page and is not sent." «O que se escreve na calculadora é calculado dentro da própria página e não é enviado.» |
| Privacy, the pages that are counted; the page not found, the ways on | The calculator is not among them | It was |
| The foot, the name a screen reader gives the two links | "For the tax return" «Para o IRS» | "Three tools" «Três ferramentas» |
| "What leaves this device", on the landing page and on About | The question stands "at the end of two pages in Portuguese", «no fim de duas páginas em português» | "three pages", «três páginas» |

## The guide to tax in Portugal, as built on 31 December 2026

The owner reads the text of the guide and merges it (`packages/content/guides/`), so these words are the owner's. The
drawing above follows them where it had the sentence: the one on Anexo G1, the one on the ruling about a swap, and the
day the rule was read.

| Where | The page | The drawing |
|---|---|---|
| Under the day, a line with three ways | "A sale is declared, even when it is not taxed. Only bought? Never declared?" «Uma venda declara-se, mesmo quando não paga IRS. Só compraste? Nunca declaraste?» Each leads to its part. On a phone it stands under the day, on a computer in the right column under the answer | Nothing |
| The sentence on Anexo G1 | "One line of its instructions says “more than 365 days”; its table and the Code say “365 or more”." «Uma linha das instruções do anexo diz «superior a 365 dias»; o quadro e o Código dizem 365 dias ou mais.» | The same since this day. Before: "Its instructions say “more than 365 days”; the Code says “365 or more”." |
| The day, and after it the budget | "Rule checked on 31 December 2026. The 2027 budget does not change the 365 days." «Regra verificada a 31 de dezembro de 2026. O Orçamento do Estado para 2027 não muda os 365 dias.» | The day alone; until this day it was 24 December 2026 |
| The ruling of 31 October 2025 on a swap | "… stays outside the tax if the conditions are met (ruling 28969)." «… continua excluída de tributação, desde que se cumpram as condições (informação vinculativa 28969).» | The same since this day. Before: without the conditions |
| The sources | Each a row of 44 px, for the finger | Lines of a list |
| The line under the quotation of the law | An ordinary paragraph | Smaller and paler |
| The last line, its link | Not bold, as on What to keep | Bold |
| The head and the foot | Name only the pages that are built | Name every page of the site |
| "For any other purchase, type its date on the front page." «Para qualquer outra compra, basta escrever a data na página inicial.» | Not shown until the front page has its field for a date (`docs/ROADMAP.md`, M4) | Shown |

## Built differently since 31 December 2026, and not yet seen by the owner

The drawing keeps the words the owner approved; the page What to keep, four places of Privacy, seven places of Help,
five of About, three of Pricing and those of the landing page have the words below. They are listed for the
owner in #879 and, for Help, About, Pricing, the landing page and the fourth place of Privacy, in #880. The words around the strip and the chart stand in
`packages/app/src/lib/worth`, and the samples of the landing page show them.

| Where | The page says | The drawing says | Why |
|---|---|---|---|
| What to keep, the line under the lead | "The Portuguese tax rules behind this list were checked on 5 November 2026." «As regras do IRS em que esta lista se baseia foram verificadas a 5 de novembro de 2026.» | "The 365-day rule was checked on 31 December 2026, the other tax rules on 5 November 2026." «A regra dos 365 dias foi verificada a 31 de dezembro de 2026, as outras regras do IRS a 5 de novembro de 2026.» | The country's profile holds one date |
| "Whatever you paid for with crypto", its reason, in English only | "Paying with crypto counts as a sale. Keep the day and the value in euros." | "Paying with crypto is taxed like a sale. Keep the day and the value in euros." | After 365 days a sale is, as a rule, not taxed; the Portuguese never said it |
| The last row on swaps, its reason | "Articles 10 and 43 of the Portuguese IRS Code do not say whether the days before the swap still count." «Os artigos 10.º e 43.º do Código do IRS não dizem se os dias anteriores à troca continuam a contar.» | "Articles 10 and 43 do not say whether the days before the swap still count." «Os artigos 10.º e 43.º não dizem se os dias anteriores à troca continuam a contar.» | No line of the page named the law |
| Privacy, its last sentence | "What the earlier version and the record page keep in the browser is on the page Cookies." «O que a versão anterior e a página do registo guardam no navegador está na página Cookies.» | "What they keep in the browser is on the page Cookies." «O que guardam no navegador está na página Cookies.» | "They" was unclear |
| Privacy, its table, the second row | "The opening of a page on the list below, a Yes or a No to the question about shares and ETFs, or a request for prices from the record page" «A abertura de uma das páginas da lista abaixo, um «Sim» ou um «Não» à pergunta sobre ações e ETFs, ou um pedido de preços da página do registo» | "That a main page of the site was opened, or that Yes or No was chosen at its one question" «Que uma página principal do site foi aberta, ou que se escolheu «Sim» ou «Não» na única pergunta que o site faz» | Older pages are counted as well, and so is the record page's request for prices |
| Privacy, "What is counted", on the question | "On “What to keep” and in the guide to tax in Portugal, both in Portuguese, one question asks whether you also hold shares or ETFs. Yes and No are links to two pages, /pt/acoes-e-etfs/sim and /pt/acoes-e-etfs/nao, and Proof of Calm counts how often each is opened." «Na página «O que guardar» e no guia do IRS, ambos em português, há uma pergunta: «Também tens ações ou ETFs?» O «Sim» e o «Não» são ligações para duas páginas, /pt/acoes-e-etfs/sim e /pt/acoes-e-etfs/nao, e o Proof of Calm conta quantas vezes cada uma é aberta.» | "On the Portuguese pages, one question asks whether you also hold shares or ETFs. Yes and No are links, and Proof of Calm counts how often each is opened." «Nas páginas em português, há uma pergunta sobre ter também ações ou ETFs. O «Sim» e o «Não» são ligações, e o Proof of Calm conta quantas vezes cada uma é aberta.» | The notice names the two pages the question stands on, and every path that is counted |
| The steps at Kraken. The import screen is drawn with the same steps at Kraken and Trade Republic: whoever builds it takes the page's words | "On the website: Documents, then a new export of the **Ledger**, as CSV. It can take from a few minutes to a week." «No site: Documentos, depois uma nova exportação do **Livro-razão** (em inglês, Ledger), em CSV. Pode demorar de uns minutos a uma semana.» | "On the website: Documents, Create export, Ledgers, as CSV. It can take from a few minutes to a week." «No site: Documents, Create export, Ledgers, em CSV. Pode demorar de uns minutos a uma semana.» | Kraken's site exists in Portuguese now. Its two help pages disagree on the button (New export, Create export) and on Ledger or Ledgers, so the button is not quoted |
| The steps at Trade Republic, on the import screen as well | "In the app: Statements, **Transaction export**." «Na aplicação: Extratos, **Exportação de transações** (em inglês, Statements e Transaction export).» | "In the app: Statements, Transaction export." «Na aplicação, em inglês: Statements, Transaction export.» | The menus exist in Portuguese; «em inglês» was not right |
| The steps, a line of its own before "At another exchange", on the import screen as well | "In both, set the start date to the day you opened the account, or earlier." «Nas duas, muda a data de início para o dia em que abriste a conta, ou antes.» | Nothing | An export covers the dates chosen, so a short period gives an incomplete file. What each form offers first is not stated by either company: Kraken's help pictures show one month, and the code of Trade Republic's web version starts three months back |
| "The name and country of the company behind it", its reason | "The tax return asks for that country." «A declaração pede esse país.» | "The tax return asks for the country of the other side of a sale." «A declaração pede o país da outra parte numa venda.» | The forms ask for the company's country and, apart from that, the buyer's, and no text says they are the same |
| The first row on transfers, its reason | "The coins are still yours. Without a note, the transfer can look like a sale." «As moedas continuam a ser tuas. Sem uma nota, a transferência pode parecer uma venda.» | "Moving coins between your own places is not selling. Without a note, it can look like it." «Passar moedas entre sítios teus não é vender. Sem uma nota, pode parecer.» | The drawn words say "is not selling" «não é vender». No text we read on income tax says it in words |
| The first row on swaps, its reason, in English only | "As a rule no income tax is due that day: the coin received takes over the cost of the one given." | "As a rule no tax is due that day: the coin received takes over the cost of the one given." | The rule is on income tax, as the Portuguese says |
| What to keep and the landing page, the line under the calendar button | "A small file. Open it to add the day to your calendar. No email." «Um ficheiro pequeno. Abre-o para pôr o dia no calendário. Sem email.» | "A small file. No email." «Um ficheiro pequeno. Sem email.», and after a press "File saved. Open it to add it to your calendar." «Ficheiro guardado. Abre-o para o juntares ao teu calendário.» | A line after the press needs a script. The button is a plain link, so the page says what to do before the press |
| Help, "What happens when I sell?" | "A sale takes units from your purchases in the order set for your country. In Portugal that is the oldest first, at the place where you sold." «Uma venda tira unidades das tuas compras pela ordem definida para o teu país. Em Portugal, saem primeiro as mais antigas, no sítio onde vendeste.» | "A sale takes units from the oldest purchases first, at the place where you sold." «Uma venda tira unidades primeiro das compras mais antigas, no sítio onde vendeste.» | The drawing says "the oldest purchases first" for every country. That is Portugal’s rule and not every country’s |
| Help, "I moved coins to my own wallet." | "Add a transfer. The coins are still yours, and every purchase keeps its date." «Adiciona uma transferência. As moedas continuam a ser tuas, e cada compra fica com a sua data.» | "That is a transfer, not a sale. Every purchase keeps its date." «Isso é uma transferência, não uma venda. Cada compra fica com a sua data.» | The drawn words say "not a sale", and no text on income tax that we read says it in words (`docs/LEGAL.md` §9) |
| Help, its first question, in Portuguese only | «Comprei há anos. Tenho de escrever todas as compras?» | «Compro há anos. Tenho de escrever tudo?» | The drawing says "I have been buying for years", which is not what the English says |
| Help, "Can you recover it for me?", in Portuguese only | «Só a tua cópia o pode trazer de volta.» | «Só a tua cópia o faz.» | The drawn sentence leaves open what the copy does |
| Help, "How do I get it onto my phone?" | "With a backup file, in three steps: back up here, bring the file over, restore it there." «Com um ficheiro de cópia, em três passos: fazes a cópia aqui, levas o ficheiro e restauras lá o registo.» | "With a backup file, in three steps." «Com um ficheiro de cópia, em três passos.» | On the site nothing leads to the steps, so nobody learned which they are |
| Help, "Why do the stripes get darker?" | "Each stripe is one purchase, and it takes a deeper shade for every year you hold it, up to eleven." «Cada risca é uma compra, e escurece um tom a cada ano que passa, até aos onze anos.» | "A purchase takes a deeper shade for every year you hold it, up to eleven." «Uma compra escurece um tom a cada ano que passa, até aos onze.» | Help never said what a stripe is, and «aos onze» asked "eleven what?" |
| Help, the answer to its first question, in Portuguese only | «as unidades são calculadas com o preço de fecho desse dia e ficam marcadas como estimativa até escreveres o número certo.» | «as unidades são calculadas com o preço de fecho desse dia e ficam marcadas como estimativa até escreveres o valor certo.» | The sentence speaks of units, and «valor» is the word for what the crypto is worth |
| About, "What leaves this device", after its first sentence | "The app will ask our server for the prices of your coins, and never say how much you have or when you bought." «A aplicação vai pedir ao nosso servidor os preços das tuas moedas, e nunca lhe dirá quanto tens nem quando compraste.» | Nothing | "Is not sent to us" may stand only with what does leave in the next sentences (`docs/LEGAL.md` §4). It stays for good |
| The same, the sentence after it, until the old record page and the planner at `/today` are both gone | "For now, this site still has an older page for recording purchases, and it asks for prices in the same way." «Por agora, este site ainda tem uma página mais antiga para registar compras, que pede os preços da mesma maneira.» | "Nothing you type on this site is sent to us." «Nada do que escreves neste site nos é enviado.» | The record page at `/` asks for the price file of a coin somebody enters. On About nobody knows what "the record page" is, and «a página do registo» reads as a sign-up page. When the drawn sentence may return: `docs/LEGAL.md` §4 |
| The same, on what is counted, until the front page is counted | "And we count how often some pages of the site are opened, without cookies and without knowing who you are." «E contamos quantas vezes são abertas algumas páginas do site, sem cookies e sem saber quem és.» | "And we count how often the main pages of the site are opened, without cookies and without knowing who you are." «E contamos quantas vezes as páginas principais do site são abertas, sem cookies e sem saber quem és.» | The front page is a main page, and it is not counted yet |
| About, "Whose prices" | "Proof of Calm uses one price a day for each coin: the daily close in euros. It is worked out from Kraken’s and Bitstamp’s public data, or it is Kraken’s own close where only Kraken has one. Where Kraken lists a coin in US dollars only, its close becomes euros at the European Central Bank’s reference rate." «O Proof of Calm usa um preço por dia para cada moeda: o preço de fecho, em euros. É calculado com os dados públicos da Kraken e da Bitstamp, ou é o fecho da própria Kraken quando só ela o tem. Quando a Kraken só tem uma moeda em dólares, o preço de fecho passa a euros à taxa de referência do Banco Central Europeu.» | "One price a day for each coin: the close, from Kraken’s and Bitstamp’s public data. Prices in dollars become euros at the European Central Bank’s rate." «Um preço por dia para cada moeda: o de fecho, dos dados públicos da Kraken e da Bitstamp. Os preços em dólares passam a euros à taxa do Banco Central Europeu.» | One wording for the source of the prices everywhere: these are three of the four sentences of Terms, letter by letter |
| About, its title on a phone | "About / Proof of Calm" «Sobre o / Proof of Calm»: the name stays on one line wherever a line holds it | "About Proof / of Calm" «Sobre o Proof / of Calm» | The drawing breaks inside the name |
| Privacy, "What is counted", the item on `/en/price` and `/pt/price` | "the old price page, /en/price and /pt/price" «a antiga página de preços, /en/price e /pt/price» | "the price page" «a página de preços» | Pricing is counted now, and two price pages in one list read like a slip |
| Pricing, the first line under "Free" | "Every purchase, sale and transfer of your crypto" «Todas as compras, vendas e transferências de cripto» | "Every purchase, sale and transfer" «Todas as compras, vendas e transferências» | Nowhere else does the page say what the record is a record of |
| Pricing, the second line under "Free" | "A stripe for each purchase, how long you have held it, and the chart" «Uma risca por compra, há quanto tempo a tens e o gráfico» | "The strip, the chart and how long everything has been held" «A faixa, o gráfico e há quanto tempo está tudo guardado» | Whoever reads this page has not seen the strip yet, and the drawn Portuguese says how long the files have been kept |
| Pricing, "How do two devices stay in step?", how its answer begins | "At first they do not: a backup file carries the record from one to the other." «De início, só num de cada vez: um ficheiro de cópia leva-o de um para o outro.» | "At first, with a backup file." «De início, com um ficheiro de cópia.» | The drawn words say that they do stay in step. The screen "Move to another device" says that the two records do not follow each other (`docs/UX.md`) |
| Landing page, the third line over the first strip, in Portuguese only | «Bitcoin, 13 de março de 2020, por 1000,00 €.» | «Bitcoin, 1000,00 € a 13 de março de 2020.» | The drawn line reads as the price of a Bitcoin on that day |
| Landing page, the sentence beside "Eleven years" | "21 November 2026, the same day as in Three years: almost eleven years in." «21 de novembro de 2026, o mesmo dia do exemplo de três anos: quase onze anos a comprar.», and on the day the owner approved "6 December 2026, the same day as in Three years: eleven years in." «6 de dezembro de 2026, o mesmo dia do exemplo de três anos: onze anos a comprar.» | "…, the same day: almost eleven years in." «…, o mesmo dia: quase onze anos a comprar.», and "…, the same day: eleven years in." «…, o mesmo dia: onze anos a comprar.» | Whoever comes from "Three weeks" has just read 6 February, so "the same day" was wrong for them |
| Landing page, the name of the three buttons, for a screen reader | "Choose a sample" «Escolher um exemplo» | "Whose record" «De quem é o registo» | The drawn name promises a person, and the answers are lengths of time |
| Landing page, the names of a sample's strip and chart, for a screen reader | "Three years: the purchases, oldest first" «Três anos: as compras, da mais antiga à mais recente» and "Three years: what the purchases have been worth, over time" «Três anos: o valor das compras ao longo do tempo», each with the name of its own sample | "Your purchases, oldest first" «As tuas compras, da mais antiga à mais recente» and "What your purchases have been worth, over time" «Quanto têm valido as tuas compras, ao longo do tempo» | The purchases are the sample's, and two lists on one page need two names |
| Landing page, under the age of one date, in Portuguese only | «Compra de 3 de janeiro de 2024» | «Comprada a 3 de janeiro de 2024» | One form with the stripes |
| Landing page, the least height of the answer to one date, on a page under 900 px | A little taller than drawn, and taller again on the narrowest pages (`docs/DESIGN.md` §8) | 300 px | An answer of years and months needs more room, and a long day in Portuguese may take two rows on a narrow page. As drawn, the part under it moved when such a date followed one of whole years |
| Landing page, in the place of the date field, while no script runs | "This is an example: a purchase of 3 January 2024. To try a date of your own, this page needs JavaScript." «Isto é um exemplo: uma compra de 3 de janeiro de 2024. Para experimentares com a tua data, esta página precisa de JavaScript.» | Nothing: the field is always there | A field that answers nothing would be worse than none |
| Landing page, under one date, until Portugal's profile has the words of its rule (#874) | Nothing | The sentence "In Portugal, the tax rule counts the days too." «Em Portugal, o IRS também conta os dias.», the day the purchase turns 365 days old, the rule, and "Conditions and source" «Condições e fonte» | The words wait for the owner's merge. The part shows itself on the day they are there |
| Landing page, under one date, while the review of Portugal's rule is overdue | "Portugal’s 365-day rule has not been checked since 24 December 2026, so it is not shown here." «A regra portuguesa dos 365 dias não é verificada desde 24 de dezembro de 2026, por isso não aparece aqui.», with the day "Checked" last showed. The sentence on the tax rule above it is away as well | Nothing: the rule is always shown | A rule nobody has checked in time is not stated as one that holds |
| Landing page, a percentage | "11%" | "11 %" | The product writes it so everywhere |
| Landing page, its description, for a search result and a shared link | "A private record of the crypto you buy: what you paid, what it is worth, and how long you have held it. The record is kept on your own device, with no account." «Um registo privado da cripto que compras: quanto pagaste, quanto vale e há quanto tempo a tens. O registo fica no teu dispositivo, sem conta.» | Nothing: a drawing has no description | "Private" is the word people doubt, so the next sentence says what it means |
| Landing page, "It stays with you", after its first sentence | The sentence of About on what the app will ask for, as above | Nothing | The reason given for About |
| Landing page, "What leaves this device" | "Nothing you type on this page is sent to us." «Nada do que escreves nesta página nos é enviado.», then the sentence on the company that hosts it, and About's two sentences on what is counted, as above | "Nothing you type on this site is sent to us." «Nada do que escreves neste site nos é enviado.», then the same, in the drawing's words | The record page at `/` is on this site and asks for prices. The sentence is true of this page |
| Landing page, "It will leave out" | "News, market movers and rewards for opening the app every day: they will find you anyway." «Notícias, as maiores subidas e descidas do dia e prémios por abrires a aplicação todos os dias: hão de encontrar-te na mesma.» | "News, market movers and rewards for opening it every day: they will find you anyway." «Notícias, as maiores subidas do dia e prémios por abrires a aplicação todos os dias: hão de encontrar-te na mesma.» | "It" was the phone, and «as maiores subidas» was half of "market movers" |
| The landing page, Pricing, the guide to tax, Help and About, the top of their first sheet on paper | The page's address, small, at the right of the site's name: "proofofcalm.com/en/help", «proofofcalm.com/pt/ajuda». About leaves its links to Terms and Risk off the paper | The name alone; the two links are drawn for a screen | Paper has no address bar, so the sheet says where it comes from, in a row that is there already; a link leads nowhere on paper |
| Under the strip, several purchases that were all made today | "All your purchases are from today." «As tuas compras são todas de hoje.» | "All of them are from today." «São todas de hoje.» | "All of them" stood alone under the strip, and nothing said of what |
| A stripe, what a screen reader says, for a month too | The three lines of a raised stripe, in their order: "Bitcoin, held for 6 years, 9 months. Bought 13 March 2020 for €1,000.00." «Bitcoin, contigo há 6 anos e 9 meses. Compra de 13 de março de 2020, por 1000,00 €.» | Words of its own: "Bitcoin. 6 years, 9 months. Bought 13 March 2020, €1,000.00." «Bitcoin. 6 anos e 9 meses. Comprada a 13 de março de 2020, 1000,00 €.» | The person who listens hears the same words, in the same order, as the person who looks |
| A stripe, its last line, in Portuguese only | «Compra de 13 de março de 2020, por 1000,00 €.» | «Comprada a 13 de março de 2020 por 1000,00 €.» | Ether is masculine, so «Ether, … Comprada» is a mistake. «Compra de» works for every coin |
| A stripe of a purchase made today, its first and last lines | "Bitcoin, bought", then "13 March 2020, for €1,000.00." «Bitcoin, contigo desde», then «Compra de 13 de março de 2020, por 1000,00 €.» | "Bitcoin, bought", then "Bought 13 March 2020 for €1,000.00." «Bitcoin, comprada», then «Comprada a 13 de março de 2020 por 1000,00 €.» | "Bought" stood there twice. «Comprada» does not go with Ether, and «Compra de Bitcoin hoje», read aloud, comes close to an order to buy |
| A stripe that is a month, its first line | "March 2024, the first held for" «Março de 2024, a primeira contigo há» and, when all of its purchases are from today, "December 2026, all from", then "today" «Dezembro de 2026, todas de», then «hoje» | "March 2024, held for" «Março de 2024, contigo há», from today as well | The age is that of the first purchase of the month, and the others are younger. Nothing is held for "today" |
| A stripe with a purchase whose amount nobody knows | It ends without an amount: "Bought 13 March 2020." «Compra de 13 de março de 2020.», and for a month "3 purchases." «3 compras.» | Nothing: every purchase of the drawing has its amount | A record can hold a purchase without what was paid |
| The chart, a month alone on the axis, in Portuguese only | «jan. 2024» | «Jan 2024» | «13 ago. 2025» stands in the same chart, and one chart takes one form |
| The sentence of a past day with one purchase, in Portuguese only | «… que tinhas investido numa só compra.» | «… que tinhas investido numa compra.» | «Numa compra» can mean "in some purchase or other" |
| The calendar of a sample, what a screen reader says on its marked day | "6 February, the day of this sample" «6 de fevereiro, o dia deste exemplo» | "6 February, today" «6 de fevereiro, hoje» | A sample stands on a day of its own, which is not today for whoever reads it |

What the first row's steps rest on: `docs/research/exchange-export-steps-2026-12.md`.

## Drawn on 28 December 2026, for the site

The owner approved this section on 29 December 2026, with the defaults of its nine points (#949). Left out of that yes
is what stands under "What is not final". A page for the 365-day calculator was drawn as well. It was dropped the same
day (ADR-0074), and its rows are gone from this section. It draws what the site needs and the first approved screens did
not show: the pages behind the foot, the two tools, and the weeks in which the site is open and the app is not
(`app=soon`). Without `app=soon` in the address, the approved pages keep their look and their order. Some of their words
changed after four AI agents had read them through: every line that differs stands in the first table of words below. Home
and every other screen of the app are as approved, but for one line on the import screen, in the same table, and for what
changed on 29 December, above.

**Pages and states**

| What | Address |
|---|---|
| The landing page before the app opens: on a phone, the first screen holds the headline, one sentence, one button, the opening day and the strip. The button leads down the same page to the sample record, "See it on a hard day" (ADR-0073) | `#landing?app=soon` |
| The second hard day, for the three years and the eleven | `#landing?day=down2` |
| Pricing before the app opens: "Before you sell" is absent, the day stands where the button was, and "Why is it free, then?" is the first question and open | `#pricing?app=soon` |
| Help and About before the app opens: pages of the site, without the app's navigation. About says the opening day in its first lines, and who makes it before anything else | `#help?app=soon`, `#about?app=soon` |
| What to keep: for Kraken and Trade Republic, where the file is; the print button before the list, which prints on two sheets. Before the opening it ends with the opening day and its calendar button, which does not print | `#keep`, `#keep?app=soon` |
| The guide: each subject once, and the 365 days written. Whether the day of purchase itself counts stands under "What the texts we read do not say" | `#guide` |
| The question about shares and ETFs, under the two tools in Portuguese, and its two answers, which lead on to the landing page. It says why we ask, and that the yes or the no is counted without knowing whose it is | `#keep?lang=pt`, `#answer/yes?lang=pt`, `#answer/no?lang=pt` |
| The legal pages. Contact opens with how to write and ends with the date of its version; the others begin with that date | `#terms`, `#privacy`, `#risk`, `#cookies`, `#contact` |
| Three of them before the app opens, each with a last section, "The versions before the opening" (ADR-0071) | `#terms?app=soon`, `#privacy?app=soon`, `#cookies?app=soon` |
| In the United Kingdom, without a connection, an address that does not exist | `#uk`, `#offline`, `#notfound` |
| The mark in one colour, and the icon cut to a shape | `#icons` |
| The picture a link shows | `#share` |

There is one page for a device without a connection, before and after the opening: only the app keeps files on a device, so
only a device that has the app can show it. Its header is the mark and the name alone, and its foot the short one of the page
for the United Kingdom, since the links of the usual two need a connection.

**New words on pages that were approved, before and after the opening**

| Where | English | Portuguese | Before |
|---|---|---|---|
| Landing page, the hard days | As it was | «Foi de propósito que escolhemos um ano difícil para o exemplo.» | Without «para o exemplo» |
| Landing page, the second hard day | "21 November 2026: almost three years in, and 11 % under."; "21 November 2026, the same day: almost eleven years in." | «21 de novembro de 2026: quase três anos a comprar, e tudo vale menos 11 % do que custou.»; «21 de novembro de 2026, o mesmo dia: quase onze anos a comprar.» | Nothing stood there |
| Landing page, under the chart: the credit, chosen by the days shown (`packages/data/DATA-LICENSE.md`, Credit) | "Reference closes derived from Kraken and Bitstamp public data, or Kraken’s own close where it is the only one"; for a record that ends before 27 November 2026, "Reference closes: Kraken’s own daily closes, from Kraken public data" | «Fechos de referência derivados de dados públicos da Kraken e da Bitstamp; nos dias em que só há o da Kraken, é esse que vale»; «Fechos de referência: os fechos diários da própria Kraken, de dados públicos da Kraken» | Nothing stood there |
| Landing page, under "It costs" | "Later there may be one thing to buy, once: Plus, about €39." | «Mais tarde poderá haver uma só coisa para comprar, uma única vez: o Plus, cerca de 39 €.» | "there will be", «haverá», which promised a sale without a day |
| Pricing, under the title | "One day there may be one thing to buy, once." | «Um dia poderá haver uma só coisa para comprar, uma única vez.» | "there will be", «haverá» |
| Pricing, what is free | "Every purchase, sale and transfer" | «Todas as compras, vendas e transferências» | ", without a limit", «, sem limite»: a record has a largest size (`docs/DOMAIN.md`) |
| Help, "Do I need every purchase?" | "The day and what you paid are enough: …"; "If that day has no price, you type the units." | «Bastam o dia e o que pagaste: …»; «Se esse dia não tiver preço, escreves tu as unidades.» | "The day is enough", «Basta o dia», which left out the amount |
| Help, "Which price is used?" | "The last daily close, in the currency of your record." | «O último fecho diário, na divisa do teu registo.» | "in euros", «em euros» |
| Help, "What happens when I sell?" | As it was | «Uma venda tira unidades primeiro das compras mais antigas, no sítio onde vendeste.» | Without «primeiro» |
| Import, where the file is at Kraken: Kraken itself says up to a week | "It can take from a few minutes to a week." | «Pode demorar de uns minutos a uma semana.» | "It can take a few minutes.", «Pode demorar uns minutos.» |
| Help and About, the address to write to | "[email]" | «[email]» | "[address]", «[endereço]» |
| Landing page and About, at the end of "What leaves this device" | "The answers to one question about shares and ETFs, at the end of two pages in Portuguese, are counted in the same way." | «As respostas a uma pergunta sobre ações e ETFs, no fim de duas páginas em português, são contadas da mesma maneira.» | Nothing stood there |

The links Terms, Risk, Contact, Privacy and "The privacy notice" lead to pages of their own; they led to About before.

**New words on pages that were approved, only before the app opens**

| Where | English | Portuguese |
|---|---|---|
| Landing page, the button | "See a sample" | «Ver um exemplo» |
| Under it, once on the whole site | "The app opens on 1 April 2027. No joke." | «A aplicação abre a 1 de abril de 2027. E não é mentira.» |
| The plain section, its title | "What it will do and what it won’t" | «O que vai fazer e o que não vai» |
| Its four headings | "It will keep", "It will read", "It will leave out", "It will cost" | «Vai guardar», «Vai ler», «Vai deixar de fora», «Vai custar» |
| Under "It will read" | "At first, the files you can export from Kraken and Trade Republic. The rest you will type in: what you paid and the day are enough to begin." | «De início, os ficheiros que a Kraken e a Trade Republic te deixam exportar. O resto vais escrever tu: para começar, basta o que pagaste e o dia.» |
| Under "It will cost" | "Nothing. The record itself will be free.", then the sentence on Plus of the first table | «Nada. O registo em si vai ser grátis.» |
| "It stays with you", and About | "When the app opens, your record stays in your browser and is not sent to us." | «Quando a aplicação abrir, o teu registo fica no teu navegador e não nos é enviado.» |
| "What leaves this device", and About: two paragraphs, and the link to the privacy notice on a line of its own | "Nothing you type on this site is sent to us. As with any website, the company that hosts it sees your IP address. And we count how often the main pages of the site are opened, without cookies and without knowing who you are." | «Nada do que escreves neste site nos é enviado. Como em qualquer site, a empresa que o aloja vê o teu endereço IP. E contamos quantas vezes as páginas principais do site são abertas, sem cookies e sem saber quem és.» |
| "What that will ask of you" «O que isso te vai pedir» | "A backup now and then. We will have no copy, so we could never give yours back." | «Uma cópia de segurança de vez em quando. Não vamos ter nenhuma, por isso nunca te poderíamos devolver a tua.» |
| "Who makes it" | "No investors, no advertisers and no token, so nobody needs you to open it more often." | «Sem investidores, sem anunciantes e sem token, por isso ninguém precisa que o abras mais vezes.» |
| The end of the landing page, under "Yours starts with one." | "The app opens on 1 April 2027."; the button "Add 1 April to a calendar"; "A small file. No email." | «A aplicação abre a 1 de abril de 2027.»; «Pôr o 1 de abril no calendário»; «Um ficheiro pequeno. Sem email.» |
| Then the two tools, their heading | "What already works" | «O que já funciona» |
| There, What to keep | "The files and dates from each exchange, before you need them, as a list you can tick." | «Os ficheiros e as datas de cada corretora, antes que façam falta, numa lista para ires marcando.» |
| There, the guide | "How Portugal taxes crypto, with the sources." | «Como a cripto paga IRS em Portugal, com as fontes.» |
| The names of the two tools, there and in the foot | "What to keep", "The guide to tax in Portugal" | «O que guardar», «O guia do IRS» |
| The foot | "About", "Risk", two links | «Sobre», «Risco» |
| Pricing, in place of the button, and the end of About's first lines | "The app opens on 1 April 2027." | «A aplicação abre a 1 de abril de 2027.» |
| Pricing, the first line under Plus | "Any year of the record, as a document" | «Qualquer ano do registo, em documento» |
| Pricing, the question about two devices | "At first, with a backup file.", before "Today, with a backup file." | «De início, com um ficheiro de cópia.», before «Hoje, com um ficheiro de cópia.» |
| Help, under its title | "How the record will work when the app opens on 1 April 2027." | «Como vai funcionar o registo quando a aplicação abrir, a 1 de abril de 2027.» |
| About, "Tax" | "The record will count the days and show the rule. It will not fill in a tax return. An accountant can, and the export will be made for one." | «O registo vai contar os dias e mostrar a regra. Não vai preencher a declaração. Um contabilista pode fazê-lo, e a exportação vai ser feita a pensar nele.» |

Before the app opens these are not there: "See it with sample data", "Open this record in the app", the field for two emails
and the count of devices.

**What the owner was asked for**

Each had a default, and on 29 December 2026 the owner said yes to all of them. Points 3, 5 and 7 have since lost their
words on the calculator (ADR-0074).

1. The day of the app's opening, 1 April 2027, and its wink. It is the day of lies in Portugal, and the wink is said once, on
   the first screen. Default: both stay.
2. The second hard day. It stands ready if the exchanges do not allow 6 December. Default: 6 December stays.
3. The calendar file with the day of the opening, 1 April, from the end of the landing page and of What to keep, only
   before the opening. No approved screen of the site had one. Default: it stays.
4. What stands on the landing page, Pricing, Help and About before the app opens, and that nothing there leads into the app.
   The first button of the landing page is settled (ADR-0073). Default: as drawn.
5. "Tu" on What to keep and on Contact. `docs/BRAND.md` §2 allows it in the app and on the landing page and asks for the
   impersonal form where tax is the subject. Default: "tu" for what the person does, the impersonal form for the rule,
   and `docs/BRAND.md` follows once the owner agrees.
6. "No token" on the landing page. It is drawn for the weeks before the opening. Default: it leaves with them, and the
   approved words return. Should it stay?
7. The foot. Before the opening it carries the two tools, and "Risk" by itself, on every page of the site. After it, the
   approved foot of the landing page and of Pricing has neither. Default: the approved foot returns.
8. The picture of a link shows the strip without its line and without the years of its stripes, since a preview is too small
   for them. `docs/BRAND.md` §5 says the strip never stands without its line. Default: as drawn, with an exception written
   there.
9. Everything else in the first table, seen as pictures.

**What is not final**

- The legal pages. The owner signs the texts. The name, the legal form, the address, the email addresses, the tax number, the
  company that carries the mail and the date of each version are blanks.
- "The versions before the opening" on Terms, Privacy and Cookies, and one row of Privacy's table. They leave with the switch
  to the new app. Until then Cookies carries, word for word, today's list of what the app keeps, and a blank marks its place.
  The list is the `cookies` part of `apps/web/messages/en.json` and of its translation, without the message on the
  public record page (`storesRecordPage`): that page leaves before the site opens.
- The count of price requests on Privacy before the opening. The page says that such a request is not recorded. On the day the
  trial's requests are first counted, the row of the open state goes in, and its sentence on devices with it. The same day
  the row on requests before the opening speaks of the earlier version alone, and Cookies adds: "The trial also keeps when
  it last got prices, so that it asks at most once an hour." «A versão em teste guarda também quando recebeu preços pela
  última vez, para não pedir mais do que uma vez por hora.»
- "When the app last got prices" on Cookies, after the opening. The app keeps that time only so as not to ask too often. It
  does not decide what is counted: the server does, from its own file (ADR-0072, Corrections recorded on 2026-12-29).
- The empty date field of the landing page. On a Portuguese phone it shows the phone's own pattern. The build checks it
  once on such a phone.
- The falls on Risk. The table lacks the falls since the last highs, and the page says so (#593).
- Risk, "What Proof of Calm does not do". The sentence on orders and advice was added on 30 December 2026 by the session
  that built the page, because before the opening nothing under the heading answered it. Its words are those of Terms. The
  owner has not seen it there.
- The guide. The part on the 365 days is written. Nine other parts and two questions, "I only bought and never sold" «Só
  comprei, nunca vendi» and "I have never declared" «Nunca declarei», stand over a marked blank. Figures and sources come
  with the owner's merge.
- "What leaves this device" speaks of the question under the Portuguese pages. The sentence goes on a page on the day the
  question does, and not before.
- "On how many devices the app is opened each day", on the landing page and on About. Privacy has said "roughly" since 29
  December, because a device that is opened only before the day's closes are out is missed. Whether the short sentence
  says so too is settled with the legal texts.
- The field for two emails on the approved landing page. It stays out until its open point in `docs/LEGAL.md` §9 is settled.
- The English name of the list that leads on is "Where to go next" since 30 December 2026. Only a screen reader says it.

## What the build has to take from elsewhere

| On the screen | The build takes | Why |
|---|---|---|
| "Before you sell" on Pricing | Nothing, until its legal read is clear: the page then names the document alone | ADR-0068 item 3 |
| "about €39" | One final price, from the day Plus can be bought | An offer names one price (`docs/LEGAL.md` §7) |
| "A sale takes the oldest purchases first", in Help, in the sale's form and on the page of a past sale | The order from the country's profile, with its source a tap away | True for Portugal and Germany. Spain and Ireland count over all places together, Italy takes the newest first, and in the US the person chooses |
| Help, opened from the foot of a public page | The foot of the public pages | Contact and Privacy are one step away on every public page (`docs/LEGAL.md` §5) |
| €5,576.20 on every English screen | The way the person's country writes numbers | ADR-0023 |

Not drawn here, and needed: the date of the close when it is older than the day before; the credit of the prices beside a
chart inside the app (under the landing page's chart it is drawn); a hidden chart label and table when amounts are hidden;
the consent and the link to the privacy notice under the email field, without which the page opens without the field; the
mark on a German date of a purchase from 2027 on; one sentence for a country that gives long holding no tax benefit
(ADR-0011); the text of an event in the calendar file, with the rule in reach where the event is a 365th day; and the first
screen for a device that suggests no country.

## Change it

The strip's drawing and the striped mark are settled. Any other change of look, order or words is shown to the owner
rendered before a document records it, and then changes here and in the document that owns it in one pull request.
