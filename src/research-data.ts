import {PublicationClient} from './data-core.ts';
import {siteBase} from './data.ts';
export const researchRelease='NW-study-2026-12-30-v1';
export const researchClient=new PublicationClient(new URL(siteBase+'normal-weather-v1/',window.location.origin).href,fetch,32_000_000,researchRelease);
