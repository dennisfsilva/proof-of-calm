# The ceiling of the owner's aim: research of December 2026

Research date: **2026-12-07**. Scope: after the owner named the aim on 2026-12-07 (EUR 100,000 a
year, or at least a very well paid side project), whether a product of ADR-0060's shape reaches it,
and which shapes reached it for teams of at most three people. ADR-0061 owns what the roadmap does
with it; nothing here is a rule.

Method: three research tracks, each one agent with about 30 web calls (small-team precedents;
Portugal's investors; English-language markets), then two agents told to refute the Portugal and the
English-markets reports. The full reports and checks are kept outside the repository, in the owner's
sandbox folder direction-review-2026-12 (`ceiling/`); this file is the summary of record. Marks: (R) the
page was opened and says so, through a summarising fetch tool, so quotes are as it returned them;
(S) only a search result said so; (P) recalled, unverified. Every figure about odds in §5 is one
researcher's judgement, not a finding.

## 1. Precedents that reached about EUR 100,000 a year with at most three people

| Product | Job, buyer, price | To about EUR 1,000 a month | To about EUR 100,000 a year | Source |
|---|---|---|---|---|
| Kryptosekken (Norway only, crypto tax calculator for private taxpayers) | Yearly tax figures; price not established | NOK 106,000 in 2018, NOK 247,000 in 2019 | NOK 1.667 M in 2021, its fourth year; NOK 4.809 M in 2022; NOK 4.242 M in 2025 (about EUR 360,000), 1 to 4 employees | (R) proff.no/selskap/kryptosekken-as/oslo/dataprogramvare-og-utvikling/IDKI27W009O for 2025; (S) purehelp.no for 2018 to 2024 |
| ProjectionLab (US, retirement planning for the financial-independence community) | Subscription and lifetime licences | December 2021, 7 months after the first revenue | USD 8,300 a month in April 2023, 23 months after the first revenue; USD 1 M a year in June 2025 | (R) projectionlab.com/blog/we-reached-1m-arr-with-zero-funding |
| Lunch Money (budgeting, USD 10 a month) | The whole product paid after a 30-day trial | Not established | May 2021, about 27 months | (R) lunchmoney.app/blog/the-new-era |

- ProjectionLab's founder stayed employed for 30 months and quit at USD 23,300 a month in November
  2023; its first revenue came from a Hacker News post, then a mention by Mr Money Mustache,
  podcasts and Discord (R, the same post).
- Kryptosekken's revenue followed the crypto cycle: fourfold in 2021, threefold in 2022, flat near
  NOK 4 M since (S).

Stalled or loss-making: Actual Budget (solo, local-first budgeting with sync at about USD 4 a month
(S), closed and open-sourced in early 2022: "There's no way a single person can possible do this alone,
especially as a side project", R, news.ycombinator.com/item?id=31206536); Maybe Finance (eight people,
USD 1.45 M crowdfunded, 50 subscribers from a waitlist of over 10,000, S); Rotki (EUR 4,400 a month in
subscriptions against about USD 50,000 a month of costs, grant-funded; `docs/research/direction-review-2026-12.md`
§3.5); Kryptoskatt AB (Sweden, 2025 turnover SEK 1.547 M, loss SEK 2.631 M, S, bolagsfakta.se);
Stackbook (a free on-device DCA journal with too few ratings to display); TaxBit's consumer app and
Accointing (closed or folded, 2023 and 2024).

The pattern the researcher drew: those that reached the level sold a job with a deadline and a
penalty (a yearly return) or a high-stakes plan (retirement), to people who already paid for the job,
yearly or per tax year from about EUR 50, to a whole country's filers or a worldwide English-speaking
community, found through one community post and then endorsements, over two to four years with the
founder employed elsewhere. Those that stalled sold tracking, sync or analytics that others give away,
under about USD 5 a month or to an audience that self-hosts, with no deadline. No precedent of a
"private record" at EUR 100,000 a year was found.

Base rates, all from self-selected founders who publish revenue (S): of 937 Stripe-verified Indie
Hackers products (2022), 54 % earn nothing and the 95th percentile is about USD 8,333 a month
(scrapingfish.com); of 3,787 earning self-funded products, 23.6 % make USD 1,000 a month or more and
6.1 % USD 10,000 or more (bigideasdb.com, 2026); the median time to USD 1,000 a month of 28 verified
products is 8 months. The researcher's reading: of launched solo products, roughly 15 to 25 % reach
USD 1,000 a month and 3 to 5 % reach USD 8,000 to 10,000.

## 2. Portugal: the investor-tax job

- The job has at least nine tools at EUR 0 to 25 a year: Tax-Wizard (EUR 25 Premium, EUR 125
  Business, "Available in 18 countries", R, tax-wizard.eu), Menos IRS (the calculation free, then
  "9,90 € por declaração" or EUR 19.90 for the XML, data "na Irlanda", R, menos-irs.pt), IRS
  Investimentos ("só pagas €12 quando descarregares o XML", R, irsinvestimentos.pt/guia), IRS Fácil
  ("sem custos", merging annexes G, J and E into the pre-filled XML, R, irsfacil.com), Fiscalis (free,
  "100% local", S), IRS Wizard, mais-valias.pt, the open-source maisvalias-tool and a Degiro script.
  No tool publishes a user count or revenue.
- The check corrected two claims: crypto is already covered free (IRS Fácil lists Binance, Coinbase
  and Kraken; Menos IRS lists crypto with first in, first out and the 365-day exemption, R), and
  on-device processing is not unique ("processados localmente no teu navegador", maisvalias-tool's
  PRIVACY.md, R).
- The law: 28 % on the positive balance (CIRS art. 72 n.º 1 c), R); for listed securities "os
  alienados são os adquiridos há mais tempo", "por referência a cada uma dessas entidades" (art. 43
  n.º 8 and 9, R, info.portaldasfinancas.gov.pt, irs43); crypto held "igual ou superior a 365 dias"
  is "excluídos de tributação (anexo G1)" (R, the authority's Criptoativos leaflet); each Anexo J line
  carries one acquisition date ("deve ser indicada a data da aquisição", R, mod_3_anexo_j.pdf, the
  model in force from January 2026); foreign-currency values at "a cotação oficial da respetiva
  divisa" (art. 23, R, found by the check).
- The brokers shrink the hand-filled group: XTB "comunica as vendas à Autoridade Tributária e estas
  aparecem pré-preenchidas no Anexo G" (R, literaciafinanceira.pt), though foreign dividends stay in
  Anexo J; Trade Republic opened a Portuguese branch in July 2026 with "cerca de 200 mil" users and an
  optional migration (R, deco.proteste.pt); art. 124 binds credit institutions to report securities
  operations (R, irs124; the check's inference that the branch will report for clients who migrate).
- DAC8 is transposed: the regime applies "a partir de 1 de janeiro de 2026" and crypto providers
  report Portuguese-resident users to the authority "até 31 de maio de 2027" (R, kpmg.com, the check;
  the statute's number, Lei n.º 26/2026, S).
- The job is not reserved to accountants: the OCC statute's art. 10 n.º 1 reserves "em exclusivo"
  only the accounts and returns of entities "que possuam ou que devam possuir contabilidade
  organizada" (R, occ.pt, estatutos2023_dig.pdf). The lawyers' reserved acts were not checked.
- The audience is unmeasured: of the 2.14 million accounts the CMVM analysed, "em cerca de dois terços
  das contas não foi realizada qualquer operação em 2024" (R, jornalpt50.pt); no count of Anexo J
  filers was found.
- The researcher's arithmetic for a EUR 15 to 30 yearly tool gave about EUR 840 a month in its base
  case; the check recomputed it and called every input an assumption without a source, so the figure
  is an illustration. Both agree that Portugal alone does not reach a salary on any defensible input.

## 3. English-language markets

- Ireland is the one market where the date itself is the tax event: each fund lot has "its own 8th
  anniversary" (S, etf.ie, an affiliate site); Revenue's manual computes movements "on a FIFO basis"
  and credits "any deemed disposals on which tax has already been paid" (R, revenue.ie, part 27). The
  acquirer is a chargeable person who files a Form 11 every year (R, the check). The rule survived
  Budget 2027 (R, dilloneustace.com), with the Finance Bill's final stages pencilled for 15 and 16
  December 2026 (S); a new Investment Account from 1 July 2027 is "indicated" and needs a commencement
  order (R, the same law firm), and the Department of Finance's roadmap lists "Review the deemed
  disposal rule" for "Budget 2028 and beyond" (read in the researcher's extract of its PDF, not
  re-fetched by the check). Households held EUR 5.6 billion of ETFs at the
  end of the first quarter of 2026 (R, centralbank.ie), possibly concentrated in few households.
  Rivals are several and mostly free: AllInvestView ("Every purchase starts its own 8-year clock",
  with a free tier of 10 holdings and 2,500 transactions, R), Vantanomic (free, R), QuickCGT (EUR 50 a
  year, S), Vest.ie and others (S). Revenue's ETF manual says that for some funds "the earliest deemed
  disposal will be in 2030" (R), so a tool must classify each fund first.
- The United Kingdom is large and served free: 584,000 people paid capital gains tax in 2024 to 2025
  against 403,000 the year before (R, gov.uk statistics), 205,000 of them on residential property;
  whatsmycgt.co.uk applies the same-day, 30-day and pool rules with "Everything runs in your browser"
  and "No sign-ups, no subscriptions, no hidden charges" (R). The product's UK profile leaves pooling to
  the accountant.
- The United States: brokers report basis for covered securities (P), Form 1099-DA carries basis only
  for units bought from 2026 at the same broker (S), and the residual gap is what Koinly and
  CoinTracker already sell at USD 49 to 599 a year.
- Australia is the incumbents' home (Sharesight, Navexa); Canada computes average cost with no date to
  track.

The check's verdict on both regional reports: medium trust; their conclusions (Portugal alone does not
pay a salary; Ireland is a small test, not proof of a higher ceiling) hold, their revenue arithmetic
does not.

## 4. What this means for the product (inference, which ADR-0061 decides on)

- A record with a free core is a side income on this evidence; no precedent of a private record at
  the aim's level was found.
- The two shapes with a small-team precedent are a yearly tax result per country, with a deadline,
  and a long-term plan with projections for a worldwide English community. Both are untested with
  this product's people.
- Building a tax result would need a new decision superseding ADR-0014's "never computes a tax
  result" for the country concerned, and a legal read first; Portugal's job is crowded, cheap and
  shrinking as brokers report.

## 5. One researcher's odds, within four years of a public launch, with one person

| Framing | EUR 100,000 a year | EUR 1,000 a month |
|---|---|---|
| A tax-year result for crypto, country by country (Portugal first, then the UK and Ireland), free record, paid per tax year at EUR 29 to 49 | 5 to 8 % | 25 to 30 % |
| One record for shares, ETFs and crypto with the return's figures or file | 3 to 5 % | 20 to 25 % |
| An edition for accountants, priced per seat | about 5 %, on thin evidence | 15 to 20 % |

A very well paid side project of EUR 20,000 to 40,000 a year from the first or second framing: 15 to
20 %, by the same judgement.

## 6. Not established

- How many Portuguese returns carry Anexo J, or Anexo G with securities; how many Portuguese holders
  sell crypto in a year.
- The revenue or users of Tax-Wizard, Koinly, CoinTracking, Sharesight, AllInvestView or any rival.
- Kryptosekken's price, user count and first channel.
- The number of Irish filers of a deemed disposal.
- Search volumes for any candidate job.
- The lawyers' reserved acts in Portugal (Lei 10/2024).
