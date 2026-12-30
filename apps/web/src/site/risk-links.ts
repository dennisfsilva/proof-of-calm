import type { CalendarDate } from '@proofofcalm/core';
import type { SiteLanguage } from '../../lib/site-messages';

// The official pages the Risk disclosure links to (docs/LEGAL.md §5): ESMA's register in the register sentence, then
// CMVM's page, the ESAs' joint factsheet on crypto-assets and MiCA of 2025-10-06 in the page's language, and BaFin's
// page. Each was read on its `accessed` day; the labels are `legal.risk.links.<id>` and say only what the page holds.

export type OfficialLink = {
  id: 'esma-register' | 'cmvm' | 'esas' | 'bafin';
  url: `https://${string}`;
  /** The same document in Portuguese, for the Portuguese page. */
  urlPt?: `https://${string}`;
  accessed: CalendarDate;
};

const FACTSHEET =
  'https://www.eba.europa.eu/sites/default/files/2025-10/0b10e48a-1a95-404c-b771-8bdb6503aac1/Updated%20Joint%20ESAs%20Factsheet%20on%20crypto-assets';
const READ = '2026-11-15' as CalendarDate;

/** The register first, as the register sentence links it; the warnings after it, in the page's order. */
export const RISK_LINKS: readonly OfficialLink[] = [
  {
    id: 'esma-register',
    url: 'https://www.esma.europa.eu/esmas-activities/digital-finance-and-innovation/markets-crypto-assets-regulation-mica',
    accessed: READ,
  },
  // The page's own address; its title is "Criptoativos: o que precisa de saber".
  {
    id: 'cmvm',
    url: 'https://investidor.cmvm.pt/PInvestidor/Content?Input=67395E0A73EB6228177F6CF6F359650D89FBDF569843E496EFE3D18D38B626E7',
    accessed: READ,
  },
  { id: 'esas', url: `${FACTSHEET}_EN.pdf`, urlPt: `${FACTSHEET}_PT.pdf`, accessed: READ },
  {
    id: 'bafin',
    url: 'https://www.bafin.de/EN/die-bafin/publikationen-daten/risiken-im-fokus/Fokusrisiken_2026/RIF_Verbraucher_2/RIF_verbraucher_sozialemedien_node_en.html',
    accessed: READ,
  },
];

/** The link's address on a page in this language. */
export const linkUrl = ({ url, urlPt }: OfficialLink, language: SiteLanguage) =>
  language === 'pt-PT' ? (urlPt ?? url) : url;
