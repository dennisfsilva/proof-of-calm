import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LongText, Subheading, unbroken } from './long-text';
import { OnThisPage } from './on-this-page';

// The long text and its index as they stand on any page; the legal pages' own use of both is in legal-page.test.ts.

const NBSP = String.fromCharCode(0xa0);
const paragraph = (words: string) => createElement('p', { key: words }, words);

describe('LongText', () => {
  it('stands what comes before the sections first, and nothing in its place where a page has none', () => {
    const sections = [{ id: 'a', title: 'Teapots', body: paragraph('They pour.') }];
    const html = renderToStaticMarkup(createElement(LongText, { before: paragraph('On pots.'), sections }));
    expect(html).toMatch(/^<div [^>]*><div class="[^"]*"><p>On pots\.<\/p><\/div><section /);
    expect(renderToStaticMarkup(createElement(LongText, { sections }))).toMatch(/^<div [^>]*><section /);
  });

  it('gives a heading of the second level its id, and lets a joined name break between its words', () => {
    const html = renderToStaticMarkup(createElement(Subheading, { id: 'lid', title: `The lid of 3${NBSP}cups` }));
    expect(html).toMatch(
      /^<h3 id="lid" class="[^"]*">The lid of <span class="inline-block[^"]*">3 cups<\/span><\/h3>$/,
    );
  });
});

describe('unbroken', () => {
  const html = (text: string, beside?: Parameters<typeof unbroken>[1]) =>
    renderToStaticMarkup(createElement('p', null, unbroken(text, beside)));

  it('leaves the words that touch a link as they are: a line may break at the edge of a box, whatever stands there', () => {
    expect(html(`cups${NBSP}`)).toBe(`<p>cups${NBSP}</p>`);
    expect(html(`${NBSP}and${NBSP}3${NBSP}lids${NBSP}`)).toBe(`<p>${NBSP}and${NBSP}3${NBSP}lids${NBSP}</p>`);
    const words = `b${NBSP}2, or a${NBSP}pot of (no.${NBSP}4`;
    const boxed = (part: string) => `<span class="inline-block @max-[15em]/page:inline">${part}</span>`;
    expect(html(words)).toBe(`<p>${boxed('b 2,')} or ${boxed('a pot')} of ${boxed('(no. 4')}</p>`);
    expect(html(words, { linkBefore: true })).toBe(`<p>b${NBSP}2, or ${boxed('a pot')} of ${boxed('(no. 4')}</p>`);
    expect(html(words, { linkAfter: true })).toBe(`<p>${boxed('b 2,')} or ${boxed('a pot')} of (no.${NBSP}4</p>`);
  });
});

describe('OnThisPage', () => {
  it('lists what stands under a section one step in, inside the entry of its section', () => {
    const body = createElement(Fragment);
    const sections = [
      { id: 'pots', title: 'Pots', body, under: [{ id: 'lid', title: 'The lid' }] },
      { id: 'cups', title: 'Cups', body, under: [] },
    ];
    const html = renderToStaticMarkup(createElement(OnThisPage, { sections, language: 'en' }));
    const lists = [...html.matchAll(/<nav\b[^>]*>.*?(<ol>.*?<\/ol>)<\/nav>/g)].map(([, list = '']) =>
      list.replace(/<(a|ol)((?: href="[^"]*")?) class="([^"]*)"/g, (_, tag, href, classes) =>
        classes.split(' ').includes('pl-4.5') ? `<${tag}${href} in` : `<${tag}${href}`,
      ),
    );
    const entry = (id: string, title: string) =>
      `<a href="#${id}"><span class="wrap-break-word min-w-0">${title}</span></a>`;
    const list = `<ol><li>${entry('pots', 'Pots')}<ol in><li>${entry('lid', 'The lid')}</li></ol></li><li>${entry('cups', 'Cups')}</li></ol>`;
    // Once for a phone and once for a computer.
    expect(lists).toEqual([list, list]);
  });
});
