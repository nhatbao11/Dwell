'use client';
import { useSavedRentals } from '../components/state/SavedDataProvider';
export function useSavedRoom(id: string) {
  const { items, saveRoom } = useSavedRentals();
  const saved = items.some((item) => item.id === id);
  return { saved, toggleSaved: () => saveRoom(id, !saved) };
}
