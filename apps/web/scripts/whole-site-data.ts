// For the tests that render every page: what the pages read, with the texts of the guide and the closes of the landing
// page's samples from their files, as the build has them (scripts/build.ts).
import type { CalendarDate } from '@proofofcalm/core';
import { loadSiteData, type SiteData, type SiteIslands } from '../src/site/site-data';
import { guideFiles } from './guide-files';
import { sampleCloses } from './sample-closes';

export const wholeSiteData = (today: CalendarDate, index?: unknown, islands?: SiteIslands): Promise<SiteData> =>
  loadSiteData(today, islands, index, guideFiles(), sampleCloses());
