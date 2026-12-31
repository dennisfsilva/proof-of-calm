import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SiteLanguageContext } from '../../lib/site-messages';
import { ContactPage } from './contact';
import { ownerValues } from './legal';

// The addresses of the Contact page: a link once the owner has filled them in, words until then.

const LANGUAGES = ['en', 'pt-PT'] as const;
type Language = (typeof LANGUAGES)[number];

const page = (language: Language, owner = ownerValues(language)) =>
  renderToStaticMarkup(createElement(SiteLanguageContext, { value: language }, createElement(ContactPage, { owner })));
const filled = (language: Language) => ({
  ...ownerValues(language),
  email: 'hello@example.test',
  privacyEmail: 'privacy@example.test',
  dsaEmail: 'dsa@example.test',
});

describe('Contact', () => {
  it.each(LANGUAGES)('links each address the owner filled in, with nothing written in advance (%s)', (language) => {
    const html = page(language, filled(language));
    const links = [...html.matchAll(/<a href="mailto:([^"]*)"[^>]*>(.*?)<\/a>/g)];
    expect(links.map(([, to, label]) => [to, label])).toEqual([
      ['hello@example.test', 'hello@example.test'],
      ['hello@example.test', 'hello@example.test'],
      ['privacy@example.test', 'privacy@example.test'],
      ['dsa@example.test', 'dsa@example.test'],
    ]);
    // In order: the sentence under the title, the row in the list, Your data, the Digital Services Act.
    expect(html.indexOf('mailto:')).toBeLessThan(html.indexOf('<h2'));
    expect(html).toMatch(/<dd[^>]*><a href="mailto:hello@example\.test"/);
  });

  it.each(LANGUAGES)('links no address that is still a mark of the owner (%s)', (language) => {
    const marks = { ...filled(language), email: '[Owner: x@y.test]', privacyEmail: '[Owner: a@b.test]', dsaEmail: '' };
    expect(page(language, marks)).not.toContain('mailto:');
    if (ownerValues(language).email.startsWith('[Owner:')) expect(page(language)).not.toContain('mailto:');
  });

  it.each(LANGUAGES)(
    'keeps the domain a reader checks whole, or breaks it before its ending, with no unseen character (%s)',
    (language) => {
      const html = page(language);
      const section = html.slice(html.indexOf('id="messages"'), html.indexOf('id="provider"'));
      expect(section).toContain('<span class="inline-block hyphens-none">proofofcalm<wbr/>.com.</span>');
      expect(section).not.toMatch(/[\u00ad\u200b-\u200d\u2060]/);
    },
  );
});
