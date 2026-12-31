// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { difference } from './alike.testing';

const drawn = (html: string) => {
  const root = document.createElement('div');
  root.innerHTML = html;
  return root;
};
const between = (one: string, other: string) => difference(drawn(one), drawn(other));

const LINKS =
  '<svg><rect x="1"></rect></svg><ol><li><a>a</a></li><li><a>b</a></li><li><a style="left: 10px">c</a></li></ol>';

describe('difference', () => {
  it('is null between two pictures that hold the same, in whatever order an element names its attributes', () => {
    expect(between(LINKS, LINKS)).toBeNull();
    expect(between('<p id="a" class="b">c</p>', '<p class="b" id="a">c</p>')).toBeNull();
  });

  it('names the place, the attribute and both values', () => {
    expect(between(LINKS, LINKS.replace('10px', '11px'))).toBe('ol > li 3 > a, style: left: 10px against left: 11px');
    expect(between('<a data-over="">x</a>', '<a>x</a>')).toBe('a, data-over: "" against nothing');
    expect(between('<a>x</a>', '<a data-over="">x</a>')).toBe('a, data-over: nothing against ""');
  });

  it('names a text, a tag, and a part that only one of them has', () => {
    expect(between(LINKS, LINKS.replace('>b<', '>d<'))).toBe('ol > li 2 > a, text: b against d');
    expect(between('<p><a></a></p>', '<p><b></b></p>')).toBe('p > a, tag: a against b');
    expect(between('<p><i></i><i id="n"></i></p>', '<p><i></i></p>')).toBe('p > i 2: <i id="n"></i> against nothing');
    expect(between('<p><i></i></p>', '<p><i></i><b></b></p>')).toBe('p > b: nothing against <b></b>');
    expect(between('<p>x</p>', '<p><b></b></p>')).toBe('p > b: nothing against <b></b>');
  });

  it('names the first of several, and the two parts themselves as such', () => {
    expect(between('<i x="1"></i><i x="2"></i>', '<i x="3"></i><i x="4"></i>')).toBe('i 1, x: 1 against 3');
    const [one, other] = [drawn(''), drawn('')];
    one.id = 'a';
    expect(difference(one, other)).toBe('itself, id: a against nothing');
  });
});
