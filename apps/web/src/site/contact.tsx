import type { ReactNode } from 'react';
import { legalPath, SECURITY_TXT_PATH } from '../../lib/site/pages';
import { siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import { emptyOwnerValue, legalValues, OPTIONAL_OWNER_FIELDS, ownerValues } from './legal';
import { LegalFrame } from './legal-page';

// How to write, and to whom, then the Impressum at launch (docs/LEGAL.md §5): the provider's identity and the contacts
// for privacy, security and the Digital Services Act. security.txt names `#security` as its Policy (docs/SECURITY.md
// §4 and §13), so that section keeps its id. The page ends on its version: nobody comes here for a date.

const FIELDS = ['name', 'legalForm', 'address', 'email', 'nif', 'vat', 'register', 'manager'] as const;

const optional = (field: (typeof FIELDS)[number]) => (OPTIONAL_OWNER_FIELDS as readonly string[]).includes(field);

type MailProps = { address: string; className?: string; children: ReactNode };
/** An address the owner filled in is a link to write to; a mark that still waits for the owner stays plain text. */
function Mail({ address, className, children }: MailProps) {
  if (!address.includes('@') || address.includes('[Owner:')) return children;
  return (
    <a href={`mailto:${address.trim()}`} className={className}>
      {children}
    </a>
  );
}
/** On a line of its own a link is 44 px high; the negative margin keeps the row as tall as the others. */
const ROW_LINK = '-my-2.5 inline-block max-w-full py-2.5';

/** A name and its value on one line; where that leaves no room for the longest word of the value, it goes under the name. */
function Field({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap gap-x-4 border-line border-t pt-2.5 pb-2.75">
      <dt className="shrink-0 basis-[max(7.5em,28%)] text-ink-2">{name}</dt>
      <dd className="wrap-break-word max-w-full flex-[1_1_7em]">{children}</dd>
    </div>
  );
}

/**
 * The provider's identity as a list; an optional field the owner left empty, or holding only spaces, has no line
 * (docs/LEGAL.md §5). The last line says that a record needs no authorisation.
 */
export function ProviderFields({ values }: { values: ReturnType<typeof legalValues> }) {
  const t = siteTranslator('legal', useSiteLanguage());
  return (
    <dl className="border-line border-b">
      {FIELDS.filter((field) => !(optional(field) && emptyOwnerValue(values[field]))).map((field) => (
        <Field key={field} name={t(`contact.fields.${field}`)}>
          {field === 'email' ? (
            <Mail address={values.email} className={ROW_LINK}>
              {values.email}
            </Mail>
          ) : (
            values[field]
          )}
        </Field>
      ))}
      <Field name={t('contact.fields.authorisation')}>{t('contact.provider.authorisation')}</Field>
    </dl>
  );
}

/**
 * The domain a reader checks, with the full stop after it, stays whole while a line holds it. Where large text leaves no
 * such line it breaks before .com: broken inside its ending, it would name another domain.
 */
const DOMAIN = {
  domain: (chunks: ReactNode) => <span className="inline-block">{chunks}</span>,
  wbr: () => <wbr />,
};

/** `owner` is the owner file; a test passes a filled one. */
export function ContactPage({ owner }: { owner?: ReturnType<typeof ownerValues> }) {
  const language = useSiteLanguage();
  const t = siteTranslator('legal', language);
  const values = legalValues(owner ?? ownerValues(language));
  const to = (href: string) => ({ ...values, link: (chunks: ReactNode) => <a href={href}>{chunks}</a> });
  const writing = (address: string) => ({
    ...values,
    mail: (chunks: ReactNode) => <Mail address={address}>{chunks}</Mail>,
  });
  return (
    <LegalFrame
      page="contact"
      lead={t.rich('contact.lead', writing(values.email))}
      versionAt="end"
      sections={[
        { id: 'write', title: t('contact.write.title'), body: <p>{t('contact.write.p1')}</p> },
        {
          id: 'messages',
          title: t('contact.messages.title', values),
          body: <p>{t.rich('contact.messages.p1', DOMAIN)}</p>,
        },
        { id: 'provider', title: t('contact.provider.title'), body: <ProviderFields values={values} /> },
        {
          id: 'privacy',
          title: t('contact.privacy.title'),
          body: (
            <p>
              {t.rich('contact.privacy.p1', { ...writing(values.privacyEmail), ...to(legalPath('privacy', language)) })}
            </p>
          ),
        },
        {
          id: 'security',
          title: t('contact.security.title'),
          body: (
            <>
              <p>{t.rich('contact.security.p1', to(SECURITY_TXT_PATH))}</p>
              <p>{t('contact.security.p2')}</p>
            </>
          ),
        },
        { id: 'dsa', title: t('contact.dsa.title'), body: <p>{t.rich('contact.dsa.p1', writing(values.dsaEmail))}</p> },
      ]}
    />
  );
}
