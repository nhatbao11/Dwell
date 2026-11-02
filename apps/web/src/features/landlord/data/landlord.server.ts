import 'server-only';
import { getRoomDetail } from '@/features/rentals/data/rentals.server';
import { LISTING_PREVIEWS, LANDLORD_THREADS } from '../mocks/dashboard';
import type { LandlordData } from '../types';
/** Replace fixtures here with the independent landlord REST API. */
export async function getLandlordData(): Promise<LandlordData> {
  const entries = await Promise.all(
    LISTING_PREVIEWS.map(async (entry) => {
      const room = await getRoomDetail(entry.id);
      return room ? { ...entry, room } : undefined;
    }),
  );
  return {
    listings: entries.filter((item): item is NonNullable<typeof item> => Boolean(item)),
    threads: LANDLORD_THREADS,
    snapshot: '24/10/2026, 14:30',
  };
}
