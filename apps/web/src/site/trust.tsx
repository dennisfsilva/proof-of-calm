import { SOURCE_URL } from '../../lib/site/pages';
import { useSiteTranslator } from '../../lib/site-messages';

// The record page's trust block (docs/LEGAL.md §4, The public record page): who built Proof of Calm and how it is paid
// for, both the owner's own words and shown as placeholders until the owner writes them; the source code, opened in a
// new tab as every outside link on the page is; what leaves the device; the host's receipt of the address, with no
// retention period until the owner's read of the host (§9); and what the record file is once Proof of Calm is gone.
export function TrustBlock() {
  const t = useSiteTranslator('site');
  return (
    <section aria-labelledby="trust-title" className="flex flex-col gap-stack-sm text-16">
      <h2 id="trust-title" className="text-20">
        {t('trust.heading')}
      </h2>
      <p>{t('trust.builtBy')}</p>
      <p>{t('trust.paidFor')}</p>
      <p>
        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-target items-center"
        >
          {t('trust.source')}
        </a>
      </p>
      <p>{t('trust.leaves')}</p>
      <p>{t('trust.address')}</p>
      <p>{t('trust.file')}</p>
    </section>
  );
}
