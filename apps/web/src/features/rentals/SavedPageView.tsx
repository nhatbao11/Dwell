'use client';

import { Alert } from '@/components/ui/Alert';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { EmptyState } from '@/components/ui/EmptyState';
import { useId, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSession } from '@/lib/auth-session';
import Link from 'next/link';
import { BookmarkPlus, Map, X } from '@/components/ui/icons';
import { useSavedRentals } from './components/state/SavedDataProvider';
import type { SavedListingItem } from './types';
import { CompareBar } from './components/saved/CompareBar';
import { SavedListingCard } from './components/saved/SavedListingCard';
import { CompareModal } from './components/saved/CompareModal';
import { ContactModal } from './components/saved/ContactModal';

const SavedMapView = dynamic(() => import('./components/saved/SavedMapView'), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="mt-4 flex h-[60dvh] min-h-96 items-center justify-center rounded-xl bg-slate-50 text-sm text-muted"
    >
      Đang tải bản đồ…
    </div>
  ),
});

export function SavedPageView() {
  const { session } = useSession();
  const [mapOpen, setMapOpen] = useState(false);
  const mapTitleId = useId();
  const {
    pageItems: listings,
    items,
    savedTotal,
    savedPage,
    savedPageCount,
    savedLoading,
    loadSavedPage,
    saveRoom,
  } = useSavedRentals();
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);

  const [feedback, setFeedback] = useState('');
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [contactingItem, setContactingItem] = useState<SavedListingItem | null>(null);

  // Toggle compare selection (max 3)
  const handleToggleCompare = (id: string) => {
    const selected = selectedCompareIds.filter((id) => listings.some((l) => l.id === id));
    setFeedback(
      !selected.includes(id) && selected.length >= 3
        ? 'Bạn đã chọn 3 căn. Bỏ chọn một căn trước khi thêm căn khác.'
        : '',
    );
    setSelectedCompareIds((previous) => {
      const visible = previous.filter((id) => listings.some((l) => l.id === id));
      if (visible.includes(id)) return visible.filter((v) => v !== id);
      return visible.length >= 3 ? visible : [...visible, id];
    });
  };

  const handleClearCompare = () => {
    setSelectedCompareIds([]);
  };

  const handleUnsave = (id: string) => {
    saveRoom(id, false);
    setSelectedCompareIds((prev) => prev.filter((item) => item !== id));
  };

  const selectedCompareItems = listings.filter((item) => selectedCompareIds.includes(item.id));

  return (
    <>
      <div>
        {/* TITLE */}
        <div className="flex items-center justify-between gap-2 sm:block">
          <div className="flex items-center gap-2">
            <h1 className="section-title">Đã lưu</h1>
            <span className="rounded-[6px] bg-info-soft px-2 py-0.5 text-caption font-semibold tabular-nums text-info sm:hidden">
              {savedTotal}
            </span>
          </div>
          <p className="mt-1.5 hidden max-w-[640px] text-body text-muted sm:mt-2 sm:block">
            Tin bạn giữ lại để xem sau. Giá và phí có thể đã thay đổi kể từ lần bạn lưu.
          </p>
        </div>

        <div className="mt-4 hidden items-center gap-4 border-b border-border sm:mt-7 sm:flex">
          <div className="relative flex min-h-10 items-center gap-2 pb-2.5 text-sm font-medium text-navy sm:min-h-12 sm:pb-3.5">
            Tin đã lưu
            <span className="rounded-[6px] bg-info-soft px-1.5 py-0.5 text-caption font-medium text-info tabular-nums">
              {savedTotal}
            </span>
            <span className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-gold" />
          </div>
        </div>

        <div className="mt-4 flex sm:justify-end">
          <button
            type="button"
            onClick={() => setMapOpen(true)}
            aria-haspopup="dialog"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-gold bg-gold px-5 py-2.5 text-sm font-semibold text-navy shadow-sm transition hover:brightness-95 sm:w-auto"
          >
            <Map size={20} aria-hidden="true" />
            Xem trên bản đồ
          </button>
        </div>
        <section aria-label="Tin đã lưu" aria-busy={savedLoading}>
          {/* COMPARE SELECTION BAR */}
          <CompareBar
            selectedCount={selectedCompareItems.length}
            totalCount={listings.length}
            maxCount={3}
            onClear={handleClearCompare}
            onCompare={() => setIsCompareOpen(true)}
          />

          {feedback && (
            <Alert tone="warning" className="mt-3">
              {feedback}
            </Alert>
          )}
          {/* SAVED LISTINGS GRID */}
          {listings.length > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:mt-5 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
              {listings.map((item) => (
                <SavedListingCard
                  key={item.id}
                  item={item}
                  isSelected={selectedCompareIds.includes(item.id)}
                  onToggleCompare={() => handleToggleCompare(item.id)}
                  onUnsave={() => handleUnsave(item.id)}
                  onContact={() => setContactingItem(item)}
                />
              ))}
            </div>
          ) : (
            <div className="mt-8">
              <EmptyState
                icon={BookmarkPlus}
                title="Bạn chưa lưu tin cho thuê nào"
                description="Khám phá các phòng trọ, căn hộ và bấm biểu tượng lưu tin để giữ lại."
                actions={
                  <Link href="/search" className="button-primary">
                    Tìm nhà ngay
                  </Link>
                }
              />
            </div>
          )}
          {savedPageCount > 1 && (
            <nav
              aria-label="Phân trang tin đã lưu"
              className="mt-7 flex flex-wrap justify-center gap-2"
            >
              {Array.from({ length: savedPageCount }, (_, index) => index + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  disabled={savedLoading || page === savedPage}
                  aria-current={page === savedPage ? 'page' : undefined}
                  onClick={() => loadSavedPage(page)}
                  className={`flex size-11 items-center justify-center rounded-lg border ${
                    page === savedPage
                      ? 'border-navy bg-navy text-white'
                      : 'border-border bg-white text-navy'
                  }`}
                >
                  {page}
                </button>
              ))}
            </nav>
          )}
        </section>
      </div>

      <DialogSurface open={mapOpen} onClose={() => setMapOpen(false)} labelledBy={mapTitleId} wide>
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-white px-4 py-3 sm:px-5 sm:py-4">
          <div>
            <h2 id={mapTitleId} className="text-base font-semibold text-navy sm:text-lg">
              Tin đã lưu trên bản đồ
            </h2>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Chọn một điểm để xem tin và địa chỉ đầy đủ.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMapOpen(false)}
            aria-label="Đóng bản đồ"
            className="icon-button shrink-0"
          >
            <X size={20} />
          </button>
        </header>
        {mapOpen && (
          <div className="p-3 sm:p-5">
            <SavedMapView
              key={session?.id || 'guest'}
              localListings={items.map((item) => item.listing)}
              tenantId={session?.roles.includes('TENANT') ? session.id : undefined}
            />
          </div>
        )}
      </DialogSurface>

      {/* Side-by-side Compare Modal */}
      <CompareModal
        isOpen={isCompareOpen && selectedCompareItems.length >= 2}
        onClose={() => setIsCompareOpen(false)}
        items={selectedCompareItems}
      />

      {/* Contact Landlord Modal */}
      <ContactModal item={contactingItem} onClose={() => setContactingItem(null)} />
    </>
  );
}
