import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

describe('index.html', () => {
  // ADR-0071 item 3: fixed text on <html>, so the look is there before any stylesheet or script.
  it('asks for the planner’s look in its own markup', () => {
    expect(html).toMatch(/^<!doctype html>\n<html lang="en" data-look="planner">\n/);
    expect(html.match(/data-look/g)).toHaveLength(1);
  });
});
