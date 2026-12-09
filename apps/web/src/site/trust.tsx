import { SOURCE_URL } from '../../lib/site/pages';
import { englishLang, useSiteLanguage, useSiteTranslator } from '../../lib/site-messages';

// The record page's trust block (docs/LEGAL.md §4, The public record page): who built Proof of Calm and how it is paid
// for, both the owner's own words and shown as placeholders until the owner writes them; the source code, opened in a
// new tab as every outside link on the page is; what leaves the device; the host's receipt of the address, with no
// retention period until the owner's read of the host (§9); and what the record file is once Proof of Calm is gone.
// In the page's language; a line its language's site file leaves in English carries `lang="en"` (CONTENT-STYLE §9).
export function TrustBlock() {
  const t = useSiteTranslator('site');
  const language = useSiteLanguage();
  const lang = (key: string) => englishLang(language, `site.trust.${key}`);
  return (
    <section aria-labelledby="trust-title" className="flex flex-col gap-stack-sm text-16">
      <h2 id="trust-title" className="text-20" lang={lang('heading')}>
        {t('trust.heading')}
      </h2>
      <p lang={lang('builtBy')}>{t('trust.builtBy')}</p>
      <p lang={lang('paidFor')}>{t('trust.paidFor')}</p>
      <p>
        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-target items-center"
          lang={lang('source')}
        >
          {t('trust.source')}
        </a>
      </p>
      <p lang={lang('leaves')}>{t('trust.leaves')}</p>
      <p lang={lang('address')}>{t('trust.address')}</p>
      <p lang={lang('file')}>{t('trust.file')}</p>
    </section>
  );
}
