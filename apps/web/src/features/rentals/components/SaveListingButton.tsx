'use client';

import { useSavedRoom } from '../hooks/useSavedRoom';
import { Heart } from 'lucide-react';

export function SaveListingButton({
  id,
  title,
  variant = 'icon',
}: {
  id: string;
  title: string;
  variant?: 'icon' | 'outline';
}) {
  const { saved, toggleSaved } = useSavedRoom(id);
  const style =
    variant === 'icon'
      ? 'absolute top-3 right-3 flex size-11 items-center justify-center rounded-full border border-white/70 bg-white/95 shadow-sm transition-transform hover:scale-105'
      : 'button-outline w-full';
  return (
    <button
      type="button"
      aria-label={`${saved ? 'Bỏ lưu' : 'Lưu tin'}: ${title}`}
      aria-pressed={saved}
      className={`${style} ${saved ? 'text-rose-600' : 'text-navy'}`}
      onClick={toggleSaved}
    >
      <Heart size={18} fill={saved ? 'currentColor' : 'none'} strokeWidth={1.7} />
      {variant === 'outline' && <span>{saved ? 'Đã lưu' : 'Lưu tin'}</span>}
    </button>
  );
}
