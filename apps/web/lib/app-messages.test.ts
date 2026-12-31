import { keyText } from '@proofofcalm/app/lib/worth';
import { describe, expect, it } from 'vitest';
import { appTranslator } from './app-messages';

describe('appTranslator', () => {
  it('gives a page the words around the strip in its language', () => {
    expect((['en', 'pt-PT'] as const).map((language) => keyText(appTranslator('worth', language), false))).toEqual([
      'A stripe for each purchase: wider for more money, deeper for longer held.',
      'Uma risca por compra: mais dinheiro, mais larga; mais tempo, mais escura.',
    ]);
  });
});
