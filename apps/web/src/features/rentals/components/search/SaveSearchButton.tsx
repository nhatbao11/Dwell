'use client';
import { Bookmark, Check } from '@/components/ui/icons';
import { useSavedRentals } from '../state/SavedDataProvider';
export function SaveSearchButton({ href }: { href: string }) {
  const { searches, saveSearch } = useSavedRentals();
  const saved = searches.some((s) => s.searchHref === href);
  return (
    <button
      type="button"
      className="button-outline shrink-0"
      aria-pressed={saved}
      onClick={() => saveSearch(href)}
    >
      {saved ? <Check size={17} /> : <Bookmark size={17} />}{' '}
      {saved ? 'Đã lưu tìm kiếm' : 'Lưu tìm kiếm'}
    </button>
  );
}
