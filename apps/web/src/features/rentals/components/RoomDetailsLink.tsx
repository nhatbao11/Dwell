import { roomDetailsHref } from '@/lib/routes';
import Link from 'next/link';
import type { RentalListing } from '@dwell/types';

/** Shared entry point: every listing navigates to its own detail route. */
export function RoomDetailsLink({
  listing,
  className,
  label,
}: {
  listing: RentalListing;
  className?: string;
  label?: string;
}) {
  return (
    <Link href={roomDetailsHref(listing.id)} className={className}>
      {label ?? listing.title}
    </Link>
  );
}
