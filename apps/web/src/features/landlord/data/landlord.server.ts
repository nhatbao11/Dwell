import 'server-only';
import type { LandlordData } from '../types';
/** Authenticated listings load through the cookie transport after the session is ready. */
export async function getLandlordData(): Promise<LandlordData> {
  return { listings: [], threads: [], snapshot: '' };
}
