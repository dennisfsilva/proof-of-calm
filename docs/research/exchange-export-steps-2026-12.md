# Where Kraken and Trade Republic name the export: the evidence (31 December 2026)

Every quote is copied word for word from the page or file at the address; "[…]" marks an omission. Nothing was read
behind a sign-in.

Kinds of evidence:

- **stated in help text**: a sentence on the company's own help page.
- **seen in a label file of the public site**: a line in a text file that the company's own web app loads. The file is
  public, but it is not a help page, and its address changes when the company publishes a new version.
- **said by a third party**: another company's page or a user's post.

## One row per label

Kraken's article is "Download or request documents on Kraken", "Last updated: December 14, 2026". The same address serves
English or Portuguese, by the language the browser asks for.

| # | Label | Exact text or label line | Address, and key for a label file | Read | Kind |
|---|---|---|---|---|---|
| 1 | Kraken: Documents | "Click your name (or profile icon) in the top-right corner. Then click Documents." | https://support.kraken.com/articles/download-request-documents | 2026-12-31 | stated in help text |
| 2 | Kraken: New export | "In the Exports section, click the New Export button in the top-right corner." | https://support.kraken.com/articles/download-request-documents | 2026-12-31 | stated in help text |
| 3 | Kraken: Ledger | "Then, select Ledger: Shows detailed execution information for both margin and non-margin trades." | https://support.kraken.com/articles/download-request-documents | 2026-12-31 | stated in help text |
| 4 | Kraken: CSV | "[…] choose your preferred file format (PDF or CSV)." | https://support.kraken.com/articles/download-request-documents | 2026-12-31 | stated in help text |
| 5 | Kraken: the time it takes | "Export requests can take anywhere from a few minutes to up to a week to process." In Portuguese: «O processamento dos pedidos de exportação pode demorar entre alguns minutos a uma semana.» | https://support.kraken.com/articles/download-request-documents | 2026-12-31 | stated in help text |
| 6 | Kraken: «Documentos» | «Clique no seu nome (ou no ícone do perfil), no canto superior direito. Em seguida, clique em Documentos.» | https://support.kraken.com/articles/download-request-documents | 2026-12-31 | stated in help text |
| 7 | Kraken: «Nova exportação» | «Na secção Exportações, clique no botão Nova exportação, no canto superior direito.» | https://support.kraken.com/articles/download-request-documents | 2026-12-31 | stated in help text |
| 8 | Kraken: «Livro-razão» | «Em seguida, selecione Livro-razão: Mostra informações detalhadas de execução para negociações com e sem margem.» | https://support.kraken.com/articles/download-request-documents | 2026-12-31 | stated in help text |
| 9 | Trade Republic: Statements | "Statements" | https://app.traderepublic.com/assets/use-locale-J8gOnMgO.js, key `protrading_profile_menu_profile_widget_statements_item_title` | 2026-12-31 | seen in a label file of the public site |
| 10 | Trade Republic: Transaction export | "Transaction export"; the line under it: "CSV export for tracking tools" | https://app.traderepublic.com/assets/use-locale-J8gOnMgO.js, keys `protrading_profile_menu_statements_transaction_export_item_title` and `protrading_profile_menu_statements_transaction_export_item_subtitle` | 2026-12-31 | seen in a label file of the public site |
| 11 | Trade Republic: «Extratos» | «Extratos» | https://app.traderepublic.com/assets/pt-oyP9EjVi.js, key `protrading_profile_menu_profile_widget_statements_item_title` | 2026-12-31 | seen in a label file of the public site |
| 12 | Trade Republic: «Exportação de transações» | «Exportação de transações»; the line under it: «Exportar CSV para ferramentas de acompanhamento» | https://app.traderepublic.com/assets/pt-oyP9EjVi.js, keys `protrading_profile_menu_statements_transaction_export_item_title` and `protrading_profile_menu_statements_transaction_export_item_subtitle` | 2026-12-31 | seen in a label file of the public site |

Rows 9 to 12 are the web version (https://app.traderepublic.com, version 2.2653.1), not the phone app. The list of items in
its Statements panel, `transaction-export` among them, is in https://app.traderepublic.com/assets/features-BIdUiN2R.js.

## A second source for the same labels

| Label | Exact text or label line | Address, and key for a label file | Read | Kind |
|---|---|---|---|---|
| Kraken: Documents; New Export; Ledger; CSV | "Documents"; "New Export"; "Ledger"; "CSV" | https://assets.kraken.com/consumer-web-app/static/chunks/async/36430.cc049ae3d964ace1.js, keys `consumer.Shell.UserMenu.Documents`, `Reports.Exports.NewExport`, `Reports.Exports.Forms.LedgerHistory.Title`, `Reports.Exports.Filters.Format.Options.Csv` | 2026-12-31 | seen in a label file of the public site |
| Kraken: «Documentos»; «Nova exportação»; «Livro-razão»; «CSV» | «Documentos»; «Nova exportação»; «Livro-razão»; «CSV» (accents are written as codes in the file, shown here as letters) | https://assets.kraken.com/consumer-web-app/static/chunks/async/47695.867107c90dc97eb0.js, the same four keys | 2026-12-31 | seen in a label file of the public site |
| Trade Republic, phone app, English | "Then click “Statements”"; "Click “Export Transaction,” select the desired date range, and click “Create.”" | https://help.waltio.com/en/articles/13744220-trade-republic-file | 2026-12-31 | said by a third party |
| Trade Republic, phone app, Portuguese | «Na app da Trade Republic, vá a Perfil → Extratos de conta → Exportação de transações e exporte em CSV.» (page dated «agosto 2026») | https://cointracking.info/pt/imports/trade-republic-impostos | 2026-12-31 | said by a third party |

Kraken's two files are the ones that the public shell of https://www.kraken.com/c/account-settings/documents names as its
English and its Portuguese (Portugal) text.

## The default period of each export

- **Kraken: about one month, inferred from pictures.** No help text states a default. It says "Ledgers require a start and
  end date." («os livros-razão requerem uma data de início e uma data de fim»), same article as rows 1 to 8. Two help
  pictures of the form with Ledger chosen each show about one month, and PDF as the format:
  - "29 Apr 2026, 00:00:00 - 29 May 2026, 23:59:59":
    https://assets-cms.kraken.com/images/51n36hrp/facade/58144b08857788a5861dce833bef79a05ad9fac7-794x834.png, in
    https://support.kraken.com/articles/208267878-how-to-export-your-account-history
  - "Jan 19, 2025 - Feb 18, 2025":
    https://assets-cms.kraken.com/images/51n36hrp/facade/c5509b7d5449e9d5989dc6ea30fdb0774e5e1ba1-423x438.png, in
    https://support.kraken.com/articles/download-request-documents

  That these are the form's own defaults, and not dates someone picked for the picture, is my inference.
- **Trade Republic, web version: from the first day of the month three months back, to today.** Read in the code, not in help
  text: `function pF(e){return e.subtract({months:3}).set({day:1})}` and
  `function vF(){hF.value=Eo(),gF.value=pF(hF.value)}`, where `Eo()` is today's date, in
  https://app.traderepublic.com/assets/features-BIdUiN2R.js.
- **Trade Republic, phone app: not established.**

## Where the sources disagree

- **Kraken's button.** Article 208267878, also "Last updated: December 14, 2026", says "click the Create Export button" and
  "Ledgers", while its own pictures show "New export" and "Ledger". The article used in rows 1 to 8 is the reverse for the
  button: its text says "New Export", and its pictures of 2025 show a window titled "Create export". The label file decides:
  it holds "New Export", and "Create export" is nowhere in it.
- **Kraken's waiting time.** Rows 1 to 8's article says "up to a week". The article it links to for the time says "it may take
  between a few minutes to a few days": https://support.kraken.com/articles/360001184986 ("Last updated: December 14, 2026").
- **Trade Republic, app or web.** Waltio says "The PDF/CSV export is only available from the Trade Republic mobile app." The
  label file and the code of the web version have the export, and getquin says "Starting April 15, 2026, Trade Republic will
  let you export your transaction history directly from its web app."
  (https://help.getquin.com/en/articles/14633614). My first report left Waltio's sentence out.
- **Kraken Pro is another path**: "click Statements", "click the Export statement button", "select Ledger"
  (https://support.kraken.com/articles/document-center, "Last updated: December 11, 2026").

## Not established

- The names in Trade Republic's phone app in Portuguese. Only CoinTracking gives them, and its «Extratos de conta» differs
  from the web version's «Extratos». Apple's listing declares Portuguese for the app
  (https://itunes.apple.com/lookup?bundleId=de.traderepublic.app&country=pt), which says nothing about the menu names.
- That a signed-in customer in Portugal sees the export in Trade Republic's web version. I saw the labels and the code only.
- What Trade Republic itself says on the export or its launch date. Its public help lists 34 different articles over seven
  countries (PT, DE, FR, ES, IT, NL, AT), and none names the export; the list is read by
  https://traderepublic.com/pt-pt/support from
  https://api.traderepublic.com/api/v1/support/strapi/landing-page-articles?jurisdiction=PT. The help inside the app is not
  public. For the date there are only third parties: getquin above; mobiFlip on 17 April 2026, "Trade Republic stellt ab
  sofort einen CSV-Export direkt in der eigenen App bereit."
  (https://www.mobiflip.de/trade-republic-bekommt-neue-export-funktion-und-outbank-zieht-sofort-nach/); a user on 15 April
  2026, "mit der heute gegen Mittag aktualisierten TR App Version 4.2616.2 funktioniert es."
  (https://forum.portfolio-performance.info/t/import-trade-republic-csv-transaktionsexport/39126).
- Which menu word every Kraken customer sees. The same label files also hold "Taxes & Documents" and «Impostos e documentos»
  (key `consumer.AccountSettings.Tabs.TaxesAndDocuments`); whether some accounts see that in place of "Documents" is unknown.
  The help text says "Documents".
- Whether Kraken's form offers a period from the opening of the account. The label files hold "Account created - now" and
  «Conta criada – agora» (key `Reports.Exports.Filters.DateRange.AccountCreatedToNow`); no help text mentions it.
