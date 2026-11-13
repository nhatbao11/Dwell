'use client';

import type { RentalListing } from '@dwell/types';
import { useSavedRoom } from '../hooks/useSavedRoom';
import { Heart } from '@/components/ui/icons';

export function SaveListingButton({
  id,
  title,
  variant = 'icon',
  listing,
}: {
  id: string;
  title: string;
  variant?: 'icon' | 'outline' | 'bar';
  listing?: RentalListing;
}) {
  const { saved, toggleSaved } = useSavedRoom(id, listing);
  const style =
    variant === 'icon'
      ? 'absolute top-2 right-2 z-20 flex size-8 items-center justify-center rounded-full border border-white/70 bg-white/95 shadow-sm transition-transform hover:scale-105 sm:top-3 sm:right-3 sm:size-10'
      : variant === 'bar'
        ? 'flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-white transition-colors hover:bg-surface active:scale-95'
        : 'button-outline w-full';
  return (
    <button
      type="button"
      aria-label={`${saved ? 'Bỏ lưu' : 'Lưu tin'}: ${title}`}
      aria-pressed={saved}
      className={`${style} text-navy`}
      onClick={toggleSaved}
    >
      <Heart
        size={variant === 'bar' ? 18 : 15}
        className="sm:size-[18px]"
        fill={saved ? 'currentColor' : 'none'}
      />
      {variant === 'outline' && <span>{saved ? 'Đã lưu' : 'Lưu tin'}</span>}
    </button>
  );
}
