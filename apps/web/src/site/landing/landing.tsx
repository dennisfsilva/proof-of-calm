import type { ReactNode } from 'react';
import { SiteFrame } from '../frame';
import { HYPHENS } from '../page';
import { DateSection } from './date';
import { Ending } from './end';
import { FirstScreen } from './first';
import { HardDay, type PartProps } from './hard-day';
import { WhatItDoes } from './plain';

// The landing page before the app opens (docs/UX.md §3), one file for each of its parts. It asks for no price: what it
// shows is a sample, worked out on the day of the build.

export function LandingPage({ language, data }: PartProps): ReactNode {
  return (
    <SiteFrame page="landing" language={language} motto tools={false} source>
      {/* No box on paper: the frame's last line keeps to the end, a part that no sheet cuts, only where the two stand in one box. */}
      <main id="main" className={`${HYPHENS} flex-1 print:contents print:[--pad:0px]`}>
        <FirstScreen language={language} today={data.today} />
        <HardDay language={language} data={data} />
        <DateSection language={language} data={data} />
        <WhatItDoes language={language} data={data} />
        <Ending language={language} data={data} />
      </main>
    </SiteFrame>
  );
}
