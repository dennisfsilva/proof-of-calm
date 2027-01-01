# Screens and flows

Every page of the public site and every screen of the app: what stands on it, what happens on it, and the rules they
share. What the product is: `docs/PRODUCT.md`. How it speaks and looks: `docs/BRAND.md`. Why it is arranged so:
ADR-0067.

**The picture of each screen is in `docs/design-reference/`**, in both languages, by day and by night: its README says
how to open one and lists what was corrected after the approval. This page says what a picture cannot: the reason, the
rule, the state nobody drew. Where the two differ, the corrections in that README come first; anything else is settled
with the owner. Arithmetic, storage and file formats are not decided here (`docs/DOMAIN.md`, ADR-0019, ADR-0056).

**Not drawn yet**: coins given away or lost, the consent under the email field, and two rare cases of a network fee;
that README says what each needs, or gives its words. Each is shown to the owner rendered before it is built
(ADR-0070 item 8), as soon as it is drawn and by 21 February 2027
(`docs/ROADMAP.md` M4). The states of §11 and what §12 keeps from the app as built were drawn on 30 December 2026, and
the owner took them as drawn on 1 January 2027 (#995). What the public site still lacked was drawn on 28 December 2026,
and the owner approved it on the 29th (#949), but for what that README calls not final.

## 1. The map

| | What is there |
|---|---|
| **The public site**, open to everyone; search engines are kept from the pages that name the owner and from the two answers about shares and ETFs (`apps/web/lib/site/pages.ts`) | Landing page · Pricing · What to keep · A guide to Portugal's rule · Help · About · Terms, Privacy, Risk, Cookies, Contact |
| **The app**, no account | **Home · Holdings · Transactions · Plan**, and **Add** as a button: Purchase, Sale, Transfer, with Import a file beside them |
| Behind the gear | Settings, with Help and About. On a computer the three stand at the foot of the sidebar |
| One step from Home | The large chart · What the colours say · A month in short · A year in review |
| One step from a list | A coin · A purchase · A sale or a transfer |
| One step from Settings | Back up · Restore a backup · Move to another device · Import a file · Export |

Four destinations, because each answers a question a person already has:

| Destination | The question |
|---|---|
| Home | How do I stand, and how old is it all? |
| Holdings | What do I have, where is it, and how old is each one? |
| Transactions | What did I do, and when? |
| Plan | What is coming? |

There is no "More", and Learn is not a destination: an explanation stands where its question comes up, or is a public
guide.

**The app's addresses.** Home is `/app`, and everything else stands under it (ADR-0071): `/app/holdings` and a coin
under it, `/app/transactions`, `/app/plan`, `/app/add` with the kind, one address for each purchase, sale and
transfer, `/app/chart`, `/app/colours`, a month and a year by their date, `/app/settings`, `/app/help`, `/app/about`,
and one for each task that keeps the record safe. `/app/sample` is the whole app on sample data. What somebody typed is
never part of an address. The public site's addresses: `docs/GROWTH.md` §2.6.

## 2. What every screen shares

1. **It opens with a sentence.** Where a figure leads, words say what it means. No screen opens with a table.
2. **One thing is loud** and the rest is an ordinary page: `docs/BRAND.md` §4.
3. **Nothing moves under a finger.** A sentence keeps the room its longest version needs, so that touching a stripe,
   hiding the amounts or turning a switch never shifts what is below.
4. **Every amount can be hidden** by one button in the corner of each page that has amounts, and on no other. Figures
   become solid bars. In a sentence, "less", "more" and the percentage disappear. A screen reader hears that the
   amounts are hidden.
5. **One price a day.** Values use the last daily close. The screen says its date when that close is older than
   yesterday. There is nothing to refresh.
6. **An estimate says so**, in words, wherever it stands: "estimated", "about".
7. **A rule is one plain sentence.** Its conditions, its source and the day it was checked are one tap behind it. The
   words come from the country's profile (`docs/JURISDICTIONS.md`), never from the screen.
8. **An arrow stands on every row that opens something**, and on no other.
9. **Whatever was done can be undone** from the place that says it was done: a purchase, a sale, an import, a deletion,
   a plan. Deleting asks once, where the button stood, and says what will be gone.
10. **An error stands under its field** and says what to do. Nothing that was typed is lost by it.
11. **Nothing interrupts.** No tour, no pop-up, no request for notifications, no "rate this app".
12. **Two languages**, each complete. Figures and dates are written the way the person's country writes them.

## 3. The public site

Every page is finished HTML before any script runs, is drawn for a phone first, has its own address in each language,
and ends with a foot: "Not an exchange, a wallet or an adviser. Crypto can lose almost all its value.", What to keep,
the guide, Pricing, Help, About, Risk, Contact, Privacy, and the other language. Until the app opens, the landing page
has the two tools just above its foot and not in it. From the opening, the landing page and Pricing have the foot that
was approved first: without the two tools, and with "About and risk" as one link. The page for the United Kingdom and
the one without a connection end with the first sentence alone. The law wants Contact and Privacy one step from every
page (`docs/LEGAL.md` §5). The motto stands above the foot of the landing page, Pricing and About, and of no other page.

### The landing page

It shows the thing before it asks for anything. In order:

| Part | What stands there | Why |
|---|---|---|
| First screen | "Your crypto, purchase by purchase.", one sentence, **Start your record** «Registar a primeira compra» ("No account. Stays on this device. Free."), "See it with sample data". The lower half is an eleven-year strip with one purchase raised and named | One loud picture, one button. Whoever reads no further has read what it is and seen what is different. The Portuguese button names what one does there. The words before it, «Começar o registo», stood right above «Sem conta» and could be read as opening an account (ADR-0073) |
| See it on a hard day | The app's own pictures, live, on sample data, worked out by the app's own code when the page is built, so that the page asks for no prices: three weeks, three years or eleven years. It opens on three years, on a day well down, and each sample names its day: "6 December 2026: three years in, and a third under." Until Kraken and Bitstamp have answered (`docs/LEGAL.md` §9) the page shows 21 November 2026, "almost three years in, and 11% under": `HARD_DAY` in `packages/app/src/lib/sample/figures.ts` decides, and the words follow it | It has to be good to open on that day, so that is the day it is shown on. A figure from the past says when it was true |
| Try it with one date | A date goes in; the purchase's age and, for Portugal, the day it turns 365 days old come out, with the rule in one sentence | The one thing on the page that is about the reader. Nothing is sent or kept. It has no page of its own (ADR-0074) |
| What it does and doesn't do | It keeps, with six purchases of the sample as its picture; then It reads, It leaves out, It costs | The plain facts, and the wit about what is missing. A phone has the first answer before its picture, so that nobody meets a list before knowing what it is |
| It stays with you | What stays on the device, what travels, what that asks of the reader | Said in full (`docs/LEGAL.md` §4) |
| Who makes it | One person, no investors, no advertisers, and a link to About | No name here, by the owner's choice (ADR-0070) |
| Your record starts with one purchase | The button again; the sign-up for two emails a year | The sign-up opens only with its consent words, a link to the privacy notice and a place where addresses are kept. Until then the page stands without it |

**Built since 1 January 2027**, at `/en` and `/pt`, in the words for the weeks before the app opens: every part above
but the sign-up. No page leads there yet and search engines are kept from it. `/` is still the record page of M3, until the
owner merges the change that puts the landing page in its place. The sentence over the first strip, the six purchases and the
answer to one date count their ages to the reader's day, or to the day of the build where that is later. The first strip
is drawn for that day too, and a sample's strip for the sample's own. A page left open moves on to the new day when the
reader comes back to it, or gives it a date after midnight; on paper that day stands beside the page's address. The
bands of the six purchases stay as drawn on the day of the build; the shade and the ruler of the answer go with its age.

"Try it with one date" opens with an example, a purchase of 3 January 2024, and a reload brings the example back. The field
takes any day from 3 January 2009, Bitcoin's first, to today. A date that is chosen, or stepped to with an arrow key, is
answered at once, and a purchase made today is "today". Once somebody types, the page answers when nothing more has
come for 0.9 seconds, or the field is left, since a browser reports every digit. A date that is missing, after today or
before Bitcoin has one sentence in place of its answer. No part under the answer moves. Nothing typed leaves the page or is
kept. Without scripts, and some seconds later where the page's script did not come, a sentence says that the answer is
an example and what the field needs. Paper has no field: the example is called one there, and a date of the reader's own
is printed with its answer alone. While the field is empty, or its date has no answer, paper shows the last answer with
its day, and not the sentence that stands on the screen.

A finger, a mouse or the keys read every strip (§10), and the purchase under them is named where the text over that strip
stood: in the first strip by its last two sentences, in a sample by the coin, its age, the day it was bought and what was
paid. That place has the height of the longest words from the start, so nothing under it moves; with the text at twice its
size in a window under 360 px it may grow once by a line. On a device whose main pointer cannot hover, a line under the
first strip says that a stripe can be touched, once it can be; its room is there from the start. Each sample opens with
"Sample data, not yours." Without the script the strips are drawn, with fewer years named
and wider gaps on a computer, and name each purchase in a list.

The chart of a sample is read the same way, and its day stands in the same place: what the purchases were worth that day,
how much more or less that was than what had been invested, and over how many purchases. That is the sentence of the app's
chart (§7). A line stands on the day, with a dot on the value and one on what had been invested. What came after it
fades towards the page's ground, as do the stripes not bought yet in the sample's strip, and the name of the highest day
is away meanwhile. In the sample of eleven years a day's words can count more purchases than stripes stay strong, because
a purchase sold since has no stripe: 30 November 2018 says "over 66 purchases", and 43 stripes stay.
Only one of the two pictures speaks: when the other is read, the first goes back to rest, and the text at rest comes back
once nobody reads. Without the script the chart is a picture with a name, and on paper it always is one.

Under the chart a row of buttons says how far back it goes, with the ranges and the words of the app's chart (§7): All,
1Y, 6M and 1M under three years of purchases, 5Y and 3Y too under eleven. A press changes the picture and never the
figure over it, which stays that of the whole record; the highest day marked is the highest of the range shown, and a day
that is read goes back to rest. Each sample keeps its own range while the page is open, and a page that is loaded again
shows all. The buttons come with the script; paper has none of them and shows the chosen range, with its dates.

**Not there yet**: the day a purchase turns 365 days old, and the rule, wait for the words of Portugal's profile (#874),
which the owner merges. Near the foot stand What to keep and the guide to tax.

### The other pages

- **Pricing.** What is free, what Plus holds, both parts of Plus shown on sample data, four fair questions. The year
  as a document is shown by its first page, made of the sample's entries of one year, and says first that it is sample
  data. While nothing can be bought it says so beside the price. "Before you sell" stays off the page until its legal read is clear
  (`docs/PRODUCT.md` §6), and then says "At first in Portugal only".
- **What to keep.** What a person needs from each exchange before the tax season, as a list one can tick, ending in the
  import or in a first purchase. A button prints it on two sheets of A4, with the ticks as they stand; before the app
  opens, a link gives a calendar file of that day.
- **The guide.** One long, dated and sourced page on how Portugal taxes crypto, in general terms. Its first part says
  on which day a purchase turns 365 days old, with two dates worked out. It never answers for a reader's own case.
- **One question** stands at the foot of these two in Portuguese: do you also hold shares or ETFs? Two links, Yes and
  No, each to a small page in Portuguese alone, and nothing else is recorded (`docs/PRODUCT.md` §8).
- **Help and About** are the same words in the app and on the site once the app is open. Until then the site's About
  speaks of the app as to come (`docs/LEGAL.md` §4), and Help has a lead that says when it opens. About carries the two
  legal statements and who makes it. The legal pages: `docs/LEGAL.md` §5.

**From the site to the app.** On a computer or an Android phone the button opens the app's first screen. In Safari on an
iPhone or iPad it opens the page that says how to install first (§5). Somebody who already has a record goes straight to
Home. **The site is public before the app is ready** (`docs/PRODUCT.md` §7). Until then the landing page's button is "See
a sample" and leads down the same page to the sample record, under "See it on a hard day" (ADR-0073), and the page says
when the app comes. It promises nothing that is not there.

**From the United Kingdom** every address shows one plain page that says why, and the legal pages stay open (ADR-0029).

## 4. The app

### Home

Top to bottom; on a computer the coins and the next buy day stand beside the chart.

1. **Where you stand**: the value, large, and one sentence with the difference in euros and percent, what was invested,
   over how many purchases and since when.
2. **The strip**. Under it, every day, how old it all is ("The oldest purchase is 2 years, 11 months old.
   15 of the 27 are at least a year old."), then the line that explains the strip, and "What the colours say". The
   second sentence stands only when more than one of the purchases, and not all, are at least a year old.
3. **What is due**, only on the day: "Today is your buy day: €100 of Bitcoin, as you planned. Bought it? Add the
   purchase."
4. **Value over time**: the chart, a line above it ("Less than you invested, since 14 November."), its ranges, and "Show
   as a table".
5. **What you hold**: each coin with its value and units, and under them, every day: "The units only move when you do."
6. **Next buy day**, for somebody who has a plan, with "Add to calendar".
7. **Backup**: when the last one was made and how many entries came after it.
8. **Looking back**: last month's page in the first week of a month, the year's in December and January.

| State | What is different |
|---|---|
| Nothing yet | The first visit (§5) |
| One purchase | "Your first purchase is worth …", and under the strip "Your purchase is 7 days old."; on its first day, "Your purchase is from today." One stripe fills the strip. Up to nine stripes carry their own words where they fit: the amount, the day, the coin |
| Under a month old | A calendar of these weeks stands where the chart will: one row at first, a row more each Monday, each purchase on its day. "On 8 January the record is a month old, and its chart begins." A week of prices says very little |
| A bad day | Nothing. The same page, with "less" in its sentence |
| Worth over eight times what was invested | The table by year of purchase stands open under the chart, because the early years can no longer be read in it |
| Over 400 purchases | A stripe is a month, and the line under the strip says so. A raised one offers "Open December 2025", which opens Holdings at that month |
| Some purchases sold whole | "… in the 182 purchases you still hold, of 205 made since November 2015." |

### Holdings

The total and its difference. Then each coin with its value, units, difference, what was invested, the average price,
one coin at the last close, and how much is at each exchange or wallet. Then every purchase by year, the oldest first
unless the person turns the order round. Over sixty rows, here and in Transactions, each year folds. A row leads with a
band as long as the purchase has been held, notched at each year, and its age in words; then the date, what was paid,
the units and, where a country counts days and the day is still ahead, that date. The age leads because it is the one
thing no exchange shows.

### A coin

Home for one coin: its sentence, strip, chart, figures and purchases, and where a country has a rule, how many units
have been held that long, with the rule's sentence.

### A purchase

- **The upper half is its stripe, seen from close by**: the shade fills the page, the age stands in it as large as it
  fits, and the lower edge is a ruler with a notch for every year.
- Then what it is worth today beside what was paid, the units (what was bought, and what a network fee took), that day's
  price, where it was bought and where it is.
- **The rule's date is a separate fact**: "Turned 365 days old on 2 January 2025.", with the rule behind it. Where time
  held changes no tax, or nobody has checked the rule, one sentence says so in its place.
- **Year by year**: for each full year held, its date and what the units still held at the end of that day were worth.
  Which years have a line, and when a value is missing: `docs/DOMAIN.md` §3.18. Where a part was sold, one line between
  the years says when, and that from there on it is the part that was kept.
- A purchase sold in part says what the kept part is worth. One that was sold whole keeps its page and its shade: "held
  for 1 year, 7 months. Bought … Sold …".

### Transactions, a sale, a transfer

Every entry by year, the newest first; a search over words, days, places and amounts; filters for the kind and the coin.
Import and Export stand here. A sale says under its row which purchases it came from and how long they had been held. A
long answer is cut at the newest 200 and says so. When an import leaves a question open ("On 5 March 2026 about 0.02 BTC
left Kraken. Where did it go?"), it waits at the top until it is answered, and the coins count as still at Kraken.

A sale's page: units, day, place, what was paid for these units, what was received, the difference between the two, the
price of one coin, each purchase it came from and, where a country has a rule, how many of the units had been held that
long, with the rule's sentence. It works out no taxable gain and no tax. A transfer's page: from, to, the fee, and "A
transfer is not a sale. Every purchase keeps its date and its shade."

### Plan

One line: "€100 of Bitcoin, on the 15th of every month." The next buy day, where, how many purchases so far. "A plan is
a reminder you set for yourself. Nothing is ever bought for you." Beside it, where there is a rule, two facts under "365
days": how many purchases have been held that long ("15 of 27") and the date of the next one, with the rule's sentence.
Where the country counts by the year, the heading is "More than a year". Days stop at the 28th, so that every month has
one. Without a plan the page says "No buy day. Not everyone needs one." and shows the facts on the rule all the same.
The next date stands only while a purchase has not reached it. Without a plan, "Add to calendar" stands only then too.
There is no goal, no end date, no progress.

### A month, a year

**A month**: what was bought and sold, the strip with that month's purchases standing taller, how old the oldest was,
and figures at its end. A month without a purchase: "No purchase this month. Everything else got a month older." **A
year**: the same, month by month, with how many purchases turned a year old in it ("Nine purchases turned a year old in
2026."), and **a picture to show**: the year's strip, a count and the oldest age. No amounts and no coins are on it, and
all stripes are equally wide, so that not even the proportions show, until the person turns that switch off. It is saved
as a file; nothing is posted.

### Settings

**Your record**: when it was last backed up; what the browser may delete, with "Ask" until it has been asked (§8); Back
up, Restore, Move, Import, Export; what the browser has agreed to; Delete everything on this device. **How it looks**: theme
(as the device, day, night), language, country, hide amounts, the strip on Home, keyboard shortcuts on a computer. There
is no setting for colours.

**A change of country** changes no purchase and no sale. When the new country counts in another currency and something
is recorded, the app asks whether the amounts were really paid in the old one, and the old country stays until somebody
answers. Nothing is converted (ADR-0053). When a sale now takes other purchases, one sentence says how far Invested
moved.

## 5. The first visit

1. **On an iPhone or iPad in Safari: install first.** "Safari may clear what a website keeps. The app on your Home
   Screen keeps its own record, and it starts empty. So install it before you type anything." Three drawn steps, and "Go
   on in Safari for now" for whoever is only looking.
2. **An empty record that is already a good screen**: "Nothing here yet. Your first purchase starts the record.", a
   hollow strip, and three ways in: **Add a purchase, Import a file, Restore a backup**. In the installed app Restore
   comes second, because a person who installs may have a file.
3. **The country is suggested and then confirmed.** "This device suggests Portugal. Yes, Portugal." The suggestion comes
   from the device's time zone and languages (`docs/JURISDICTIONS.md` §3), never from its internet address. Choosing
   another country from the list confirms it: nobody is asked twice. Until somebody has answered, no date under a
   country's rule is shown anywhere; ages are. Rejected: taking the suggestion silently, because a wrong country dates
   every purchase under the wrong rule.
4. **"What it will look like"**: a sample record under the empty one, marked "Sample data, not yours.", to look at only.
5. **The whole app on sample data**, from the landing page: a bar on top says so, everything can be changed, and "Start
   your own" leaves it. The sample lives in memory. It never reaches the person's record, storage or backup.

No tour, no set-up form, no questions about the person. Rejected: opening on sample data, because the first thing a
person sees in their own app should be theirs.

## 6. The flows

### Add, edit, delete

**A form is a sentence with blanks**: "I bought €100 of Bitcoin on 3 December 2026 at Trade Republic and got about
0.0018 BTC." On a phone it is a page of its own that slides up, without the tab bar; on a computer a panel beside the
record. All forms have one frame: the switch between Purchase, Sale and Transfer, the strip, one line under it, the
blanks in one order (figure, coin, day, place, then what differs), and Save at the foot. So nothing moves when the kind
changes, and Save is always in the same place, above the keyboard.

| | Purchase | Sale | Transfer |
|---|---|---|---|
| The figure | What left the account, fees included | Units sold, or "All of it" | Units that arrived |
| The coin | The coin of the page it was opened from | One that is held | One that is held |
| The day | Today; no day that has not come | The same, not before the record begins | The same |
| The place | Optional | Where it was sold, of the places that had it that day | From where, to where |
| The rest | Units, estimated from that day's close until typed over | What was received, after fees | The network fee, optional |
| The line below | "At the close of 2 December 2026. Type over it with the figure on your confirmation." | Which purchases it takes from, in the order the country's profile sets | "A transfer is not a sale. Every purchase keeps its date." |
| The strip | A pale stripe opens where it will stand | The stripes it takes from get narrower | The ones that move stand up |

- **A new purchase opens filled in**, so that a buy day is one tap and Save: amount, coin and place come from the plan
  or, without one, from the last purchase. Opened from a coin or a purchase, it takes that coin. With amounts hidden the
  amount starts empty, and in an empty record the place does too.
- Units somebody typed or imported are never worked out again. Clearing the field brings the estimate back.
- Changing the kind asks nothing and loses nothing. Leaving with something typed asks "Discard what you typed?", on
  every way out: Close, a tap beside the panel, Escape, Back, closing the tab. A change to an old entry asks "Discard
  your changes?"
- **After Save, the same places again**: the sentence, whole; at most one warm line; Undo at the top; "Add another" and
  "See this purchase" where Save was. Rejected: a message that flies in and vanishes with the only way back.
- After the first purchase one line offers to ask the browser not to clear the record, and shows what it answers (§8).
- "I don’t know what I paid" takes the amount away. Such a purchase counts in what is held and adds nothing to Invested. A
  present is a purchase of 0: its cost is known.
- "Add a note" is folded in every form. A note, and a fee that a file kept apart, stand on the entry's page and in Export
  (ADR-0056).
- The coin of a purchase is chosen in a search, whose last line is "Missing a coin?". A sale and a transfer offer the
  coins that are held, and say so when nothing is.
- A sale or a transfer of more units than the record has at that place on that day is not saved. The error says how many
  there are, and that a purchase or a transfer is missing (ADR-0072 item 17).
- An entry that a later one depends on cannot be taken away or made smaller: "That would leave the sale of 14 August 2025
  short by 0.02000000 ETH. Correct this purchase or that sale, or add the purchase that is missing."

### Import

1. **Choose a file**, or drop it. "The file is read on this device. It is not sent anywhere, and nothing is added before
   you have seen it." Under it, where each exchange hides its export.
2. **Look at it.** What file it is and its span; the strip with faint stripes for what it would add; the questions; the new
   purchases, ticked, each of which can be left out; what is already there and what is left out, folded, each with its
   reason. Rows left out that the person has to write down stand apart from those that nobody has to.
3. **Add 9 purchases.** Then the count, the strip, and "Undo this import", which takes back the whole import and nothing
   else.

**The questions.** The import can go on without an answer. No answer that would change something is chosen beforehand.

| The question | What each answer does | Until somebody answers |
|---|---|---|
| Is this one you already have? | The same one: the file's figures take the place of what was typed, and undoing the import brings that back. An import changes a typed entry in no other case; `docs/DOMAIN.md` §3.13 and ADR-0056 get this exception when it is built. Another one: it is added | It is left out |
| Is this the same place as one in the record? | Yes: the two become one place. No: they stay two | They stay two places |
| Where did the coins that left the exchange go? | To a wallet of mine: a transfer. I sold it or paid with it: a sale, and after the import the person writes down what they got. I'll say later, which stands chosen: no entry is written, and the question waits in the record with the coin, the units, the day and the place (ADR-0072 item 8) | It is marked in Transactions, and the coins count as still at the exchange |

A wrong file says which one works. A file that brings nothing new says "Nothing was added twice." Files read today:
Kraken's ledger and Trade Republic's transactions, and the page names no other.

### Keep it safe: Export, Back up, Restore, Move

- **Export** is a table for a spreadsheet, by year, with its first rows shown before it is saved. Folded under it, "For one
  tax year" is the file for an accountant, free, in the shape of the person's country (ADR-0014). It computes no tax.
- **Back up** makes one file with everything in the record, says what is in it and that anyone who has it can read it.
  Then: "Now put it somewhere that is not this device."
- **Restore** shows what is in the file beside what is here before anything changes. When both have entries there are
  two ways: "Add what is missing here" keeps everything that is here, and "Replace everything here" names what would go
  and saves what is here to a file first (ADR-0019).
- **Move to another device** is three steps: back up here, bring the file over, restore there. "After that there are two
  records, and they do not follow each other."

### Add to calendar

One file for the calendar a person already uses: the buy day and, where a country has a rule, the days on which
purchases turn 365 days old, or more than a year old where the country counts so. Those are not ticked at first, unless
there is no buy day. The file holds coins and dates and no amounts, because calendars are often kept online.

## 7. The pictures

**The strip** is described in `docs/BRAND.md` §5. On a screen it does one thing more: a finger, a pointer or the arrow
keys raise a stripe, the sentence above turns into that purchase, and the line below offers to open it.

**The chart** answers one question, how what is held has done against what was paid for it.

- Value over time in the strip's shades, oldest at the bottom, in euros from zero. What was invested is a step line in
  ink with its name on it. The highest day is marked with its date.
- It opens on everything. Ranges: All, 5Y, 3Y, 1Y, 6M, 1M, and only those shorter than the record. The range is kept
  from Home to a coin to the large chart. **It changes the picture, never the headline**, so nobody can choose a better
  day.
- A finger on it turns the sentence above into that day, and the stripes not bought yet step back.
- About a year is drawn day by day, up to five and a half years week by week, more month by month, and it says which.
- The large chart numbers the first purchase, the sales and the transfers, and tells them in words below. A table by
  year of purchase holds the same facts for whoever does not read charts.
- The source of the prices stands under it, and is the last line of every other page of the app that shows a value
  (`packages/data/DATA-LICENSE.md`).
- Left out: candles, a logarithmic axis, the day's change, a small line per coin, an average time held, a projection.

**What the colours say** is the key: each shade a person's record has, how many purchases have it, and what was invested
in them. "The colours say when. They never say how much it is worth."

## 8. The data lives on the device, so the app takes care of it

| Where | What can happen | What the app does |
|---|---|---|
| Safari on an iPhone or iPad | Safari may clear what a website keeps, and the installed app starts empty | Install first (§5). In Safari, one line says so and names the backup |
| Safari on a computer | The same: WebKit names no device that is spared | The same line and the backup. Nobody is asked to install first |
| The app on the Home Screen | It keeps its own record | "Kept by the app on this iPhone." |
| Every other browser | It may clear data when space runs out | Offers, after the first saved purchase and in Settings, to ask the browser to keep it, and shows the answer, whichever it is. The browser is asked only when the person presses "Ask" |
| Any device | It can be lost | Home and Settings say when the last backup was made and how much came after it. No nagging, no red dot |

The app as built asks the browser by itself, after the first entry (ADR-0004, ADR-0019, ADR-0033, ADR-0067 item 5).
These documents change with the button.

No text names a number of days after which a browser clears anything: Safari's own number counts days of using Safari,
which nobody can check. Later, encrypted sync (ADR-0068).

**Reasons to come back**, none of them a price: the buy day, a month in short, a year in review. They wait in the app,
and the buy day also in the person's own calendar. Later, two emails a year for those who asked. No push notifications.

## 9. On a computer

From 900 px the tab bar becomes a sidebar with the four destinations, Add, and Settings, Help and About at its foot.
Home puts the coins and the next buy day beside the chart. Holdings and Transactions become dense tables; an open
purchase has the others beside it. Forms are a panel, so that the record stays in sight while somebody types from an old
statement.

| Key | What it does | Key | What it does |
|---|---|---|---|
| 1 to 4 | The four destinations | J, K | The next older or newer purchase |
| A | Add | ← → | Along the strip or the chart |
| / | Search transactions | Page Up, Page Down | A long step forward or back, along the strip or the chart |
| H | Hide or show amounts | Home, End | To the start or the end of the strip or the chart |
| ? | This list | Enter | Open the raised stripe |
| Esc | Put a raised stripe down, or the chart back on its last day, then close | | |

Single keys can be turned off in Settings, which WCAG 2.1.4 asks for.

## 10. For everyone

WCAG 2.2 AA is the floor (`docs/ENGINEERING.md`). What this look asks for beyond it:

- **Nothing is said by colour alone.** A stripe's age is in words, in a gap or in a notch as well; less and more are
  words and a sign.
- Each stripe is a named thing for a screen reader: "Bitcoin, held for 2 years, 11 months. Bought 3 January 2024 for
  €1,500.00." The chart reads aloud each day it draws. The app's large chart has its table (§7); the
  charts of the landing page have none.
- The strip is one Tab stop, on the purchase where the keys were last, at first the one that always stands taller, else
  the newest. Before a script can answer, a sample's purchases are words and no stop. The keys of §9 go along it, and a
  long step is ten purchases. Escape puts the raised stripe down and keeps the place; pressed again, it closes the panel
  around the strip. The first press works wherever the focus is, as while a mouse reads the strip, and with the focus
  outside the strip it also does what it does there. A tap or a click anywhere else puts the stripe down too.
- The chart is one Tab stop too, at rest on its last day. An arrow key goes to the next or the previous day drawn. That
  is mostly a day, a week or a month away, but nearer at the two ends and around a purchase, a sale or the highest day,
  so each step says its date. A long step is twelve days drawn. Escape goes back to the last day; pressed again, it closes
  the panel around the chart. As with the strip, the first press works wherever the focus is, and so does a tap or a click
  anywhere else.
- Under a finger, a tap raises a stripe and never opens it: the link below the strip does that. A finger that scrolls
  past raises nothing; one that rests for a moment first (130 ms, `packages/ui/src/lib/read-finger.ts`) reads until the
  page takes the touch to scroll. Outside a strip or a chart a finger puts away what is read there only as it lifts, so
  one that scrolls the page up to the words leaves them. Under a mouse a stripe rises by itself and a click opens it. A
  mouse that lies still while the page scrolls a strip or a chart under it reads nothing until it moves or is pressed:
  what stood there stays, the words at rest or what the keys or a finger read.
- Shades stand at 3 to 1 against the ground, text at 4.5 to 1, also inside a stripe.
- Whatever a finger can drag, a tap and the arrow keys can do.
- At 320 px and with text at 200 % nothing scrolls sideways and nothing is cut.
- With reduced motion nothing moves; the state after it is there at once.
- The motto is marked as English on Portuguese pages.

## 11. States that are easy to forget

Each address opens the state in `docs/design-reference/index.html`. That README lists every other one.

| State | What the person sees | Drawn at |
|---|---|---|
| Offline | Everything, with the last prices it has and their date | `#home?state=older` |
| Offline before any price has arrived | Units, days and what was invested; the value waits, in words | `#home?state=noprices` |
| The newest close is older than yesterday | The figure, and the date of its close, the same day on every screen | `#home?state=older` |
| A purchase from before the first close of its coin | Its units have to be typed; its value begins with the first close | `#add?state=early`, `#chart?person=long&state=early` |
| A coin of which only part has prices, or a coin without any | What is missing is said beside the total, never left out silently | `#home?state=missing` |
| Everything was sold | "Nothing is left to hold. Everything stays written down." Transactions keeps it all | `#home?person=sold` |
| The browser refuses to store anything | It says so before anything is typed, and nothing pretends to be saved | `#first?state=refused` |
| The browser may delete the record when space runs out | One line with "Ask", and then the answer (§8) | `#settings?state=asked`, `#settings?state=agreed`, `#settings?state=declined` |
| The device has no room left | The form says that nothing was saved, and keeps what was typed | `#add?state=full` |
| The app open in two tabs | Both show the same record | Nothing to draw |
| A purchase deleted in another tab while it is being changed | The form says so. "Add it again" or "Close" | `#edit/p1?state=gone` |
| A sale of more units than the record has there | What the record has, and what is missing (§6) | `#sale?state=few` |
| A change that would leave a later sale short | Which sale, and by how much. It is not saved | `#sale/s1?state=needs` |
| A country whose rule is under review | The ages stay; the rule's date is gone, and one line says why | `#purchase/p1?state=review` |
| A country that gives long holding no advantage | One plain sentence (ADR-0011) | `#purchase/p1?country=ie` |
| A country whose rule nobody has checked | No rule and no date, and one sentence that says so | `#purchase/p1?country=xx` |
| A German purchase from 2027 on | Its date, marked as depending on a law not yet made | `#purchase/p1?country=de&state=draft` |
| 29 February | A purchase of that day is a year older on 28 February in other years. In Portugal the 365 days can end a day before a full year, and the page says why | `#purchase/p1?person=steady`, under "Conditions and source" |
| Amounts of nine digits | The figure gets smaller and never leaves its place | `#home?person=large` |
| The record was saved by a newer version of the app | One page says so, with Reload. Nothing is written over it | `#home?state=newer` |
| Some entries cannot be read | They are set aside and kept. One line says how many, that they are not counted, and leads to Restore | `#home?state=aside` |
| The record cannot be opened | It says so and offers to try again. An empty record is never shown in its place | `#home?state=shut` |
| A screen does not load after an update | It says that the record has not changed, with Reload | `#holdings?state=unloaded` |
| A new version is ready | One line, with Reload. It never reloads by itself while something is being typed | `#home?state=ready` |
| A purchase whose cost nobody knows | Its units, its value and its age. It stands outside "Invested", and the total says how many units that leaves out | `#home?person=mixed`, `#purchase/p1?person=mixed` |
| A present | Received, and not bought. It cost 0, and its age counts from the day it came | `#purchase/p5?person=mixed` |
| A network fee that used a purchase up | The purchase keeps its page, which says so and names the purchase its cost now counts in (ADR-0072 item 14) | `#purchase/p2?person=mixed`, `#purchase/p3?person=mixed` |
| The rule of the person's country changed | One dated line on Home, once (ADR-0014) | `#home?state=rulechange` |

## 12. Settled on 2026-12-27, before the building

The re-plan answered what ADR-0067 had left open. A choice of look or words among these is still shown to the owner
rendered.

| The question | The answer |
|---|---|
| Which language stands at `/` | The English landing page, in place, with `/en` as its proper address. The other language is one link away, and nobody is sent anywhere |
| How somebody with a record gets to it from the site | With the button everybody uses: `/app` opens on the record when there is one. No cookie, no mark on the device |
| Where the country, the currency and the coins live without a plan; how an amount holds its fee; what "Invested" and the average count | ADR-0072 |
| Whether the planner of M2 can still be reached | Yes, unlinked, until the new app takes its place (ADR-0071) |
| A device that suggests no country | The question stands with no suggestion, and the list opens at once: the countries whose rule has been read, then "Another country", which means no rule's date and asks which of the four currencies the amounts are in. The United Kingdom is not on the list while the site is shut there |

**Kept from the app as built**, and drawn on 30 December 2026 ("Drawn on 30 December 2026, for the app" in
`docs/design-reference/README.md`): the file for a tax year and the notice of a changed rule (ADR-0014); a purchase of
unknown cost, notes, a fee kept apart and the import's questions (ADR-0056); adding only what is missing in Restore
(ADR-0019); the states that keep the record safe (ADR-0019, ADR-0033); the question about the currency (ADR-0053); the
sentence for a country that gives long holding no advantage (ADR-0011); and "Missing a coin?" (ADR-0052).

**Dropped.** What a person stored stays in their record and in every backup (ADR-0072), except where nothing was stored.

| What | Why | From |
|---|---|---|
| Templates, the first run, the acknowledged text | A plan is a reminder now, not a strategy | ADR-0009, ADR-0047 |
| The end date, the sell window, End buying, skip and pause, "Bought as planned" | They served a schedule that could be missed. Nothing can be missed any more | ADR-0003, ADR-0009 |
| A plan over several coins | The approved plan is one coin; two purchases say the same | ADR-0072 |
| A holding rule of one's own | Beside a country's name it would state the law wrongly | ADR-0072 |
| The yearly check of units and the yearly review of the plan | A coin's page shows the units at each place. Help says what a difference means | ADR-0013, ADR-0039 |
| The simulator | It shows what might have been, and no one's record | ADR-0011, ADR-0048 |
| The Red day page and its banner | A bad day has nothing to announce (§4) | ADR-0013 |
| Learn's page and its "Why?" sheets | `docs/EDUCATION.md` says where each text goes | ADR-0048 |
| The country cards, in the app and on the site | The rule stands where its date does, with its source; the guide covers Portugal. The profiles stay | ADR-0014, ADR-0031 |
| The allocation bar, and a coin's price with the average drawn in it | Three pictures and no more (ADR-0066) | ADR-0022 |
| Prices in a second currency, live prices, the change of a day | One close a day, in one currency | ADR-0012, ADR-0067 |
| Importing the first prototype's file, and pasting a backup as text | The prototype was the owner's own, and its reader stays in the core for the tests. A file does what the paste did | `docs/DOMAIN.md` §7 |
| German screens | German is set aside; a device set to German opens in English | ADR-0061 |

## 13. Rejected, with the reason

| Idea | Why not |
|---|---|
| One timeline as the whole app | It is a notebook, and it does not answer how somebody stands |
| A destination named after a tax rule | Empty or wrong in most countries |
| Home built round a goal | It forces a goal on people and leans towards telling them to buy more |
| Portfolio and Activity as names | The first promises advice on a mix, the second is what a feed is called. A quick test with people can still overrule this |
| Adding in a window over the screen, on a phone | The window moved whenever the kind changed. The fault was in the forms, which now share a frame; a page gives them the whole height above the keyboard |
| A range that also changes the headline | People would choose the range that flatters or frightens |
| Birthdays: a line on the day, a list of the days ahead, dates for the calendar | Whoever buys on the same day of every month would read the same line every month (ADR-0073) |
| A page for the 365-day calculator | For one purchase the answer is the same date a year later, at most a day off. For many it is one date at a time (ADR-0074) |
| "Day 1,065", a countdown to a date | Nobody says an age in days, and a countdown is a finish line |
| Prices that refresh | They bring people back for the wrong reason, and the source is one close a day |
