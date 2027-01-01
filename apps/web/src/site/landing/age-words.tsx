import { ageText } from '@proofofcalm/app/lib/worth';
import type { Age } from '@proofofcalm/core';
import { appTranslator } from '../../../lib/app-messages';
import type { PageLanguage } from '../../../lib/site/pages';

/**
 * The app's words for an age, once on the page and shown to nobody, for the script that counts the ages to the
 * reader's day (islands/landing-today.ts). A form that ends in 2 is the plural: the script puts its own number there.
 */
export function AgeWords({ language }: { language: PageLanguage }) {
  const worth = appTranslator('worth', language);
  const say = (part: Partial<Age>) => ageText(worth, { years: 0, months: 0, days: 0, sinceYear: 0, total: 0, ...part });
  const [y1, m1, both] = [say({ years: 1 }), say({ months: 1 }), say({ years: 1, months: 1 })];
  if (!both.startsWith(y1) || !both.endsWith(m1)) throw new Error(`"${both}" is not "${y1}" and then "${m1}"`);
  const forms = {
    y1,
    y2: say({ years: 2 }),
    m1,
    m2: say({ months: 2 }),
    d1: say({ days: 1 }),
    d2: say({ days: 2 }),
    d0: say({}),
    join: both.slice(y1.length, -m1.length),
  };
  return (
    <template data-age-words="">
      {Object.entries(forms).map(([form, text]) => (
        <span key={form} data-form={form}>
          {text}
        </span>
      ))}
    </template>
  );
}
