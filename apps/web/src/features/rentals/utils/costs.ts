import type { RentalListing } from '@dwell/types';

export function fixedMonthlyCost(listing: RentalListing): number | null {
  if (listing.basePriceMonthly === null) return null;
  return (
    listing.basePriceMonthly +
    listing.fees.reduce((sum, fee) => sum + (fee.kind === 'FIXED' ? fee.amount : 0), 0)
  );
}
