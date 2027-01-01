import type { ReactNode } from 'react';
import { SiteFrame } from '../frame';
import { HYPHENS } from '../page';
import { DateSection } from './date';
import { Ending } from './end';
import { FirstScreen } from './first';
import { HardDay, type PartProps } from './hard-day';
import { WhatItDoes } from './plain';

// The landing page before the app opens (docs/UX.md §3), one file for each of its parts. It asks for no price: what it
// shows is a sample, worked out on the day of the build; its script (islands/landing.ts) counts the ages to the reader's.

export function LandingPage({ language, data }: PartProps): ReactNode {
  return (
    <SiteFrame page="landing" language={language} motto tools={false} source day={data.today}>
      <main id="main" className={`${HYPHENS} flex-1 print:block print:[--pad:0px]`}>
        <FirstScreen language={language} today={data.today} />
        <HardDay language={language} data={data} />
        <DateSection language={language} data={data} />
        <WhatItDoes language={language} data={data} />
        <Ending language={language} data={data} />
      </main>
    </SiteFrame>
  );
}
