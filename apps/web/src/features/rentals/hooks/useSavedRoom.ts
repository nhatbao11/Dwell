'use client';
import { useSavedRentals } from '../components/state/SavedDataProvider';
import type { RentalListing } from '@dwell/types';
export function useSavedRoom(id: string, listing?: RentalListing) {
  const { items, saveRoom } = useSavedRentals();
  const saved = items.some((item) => item.id === id);
  return { saved, toggleSaved: () => saveRoom(id, !saved, listing) };
}
