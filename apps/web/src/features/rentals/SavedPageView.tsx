'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookmarkPlus, Info } from 'lucide-react';
import { useSavedRentals } from './components/state/SavedDataProvider';
import type { SavedListingItem } from './types';
import { CompareBar } from './components/saved/CompareBar';
import { SavedListingCard } from './components/saved/SavedListingCard';
import { SavedSearchRow } from './components/saved/SavedSearchRow';
import { CompareModal } from './components/saved/CompareModal';
import { ContactModal } from './components/saved/ContactModal';

export function SavedPageView() {
  const {
    items: listings,
    searches,
    saveRoom,
    removeSearch,
    toggleSearchNotification,
  } = useSavedRentals();
  const [activeTab, setActiveTab] = useState<'listings' | 'searches'>('listings');
  // Default selection matching mockup (cards 1 and 2 are selected)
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

  const handleDeleteSearch = (id: string) => {
    removeSearch(id);
  };

  const handleToggleNotification = (id: string) => {
    toggleSearchNotification(id);
  };

  const selectedCompareItems = listings.filter((item) => selectedCompareIds.includes(item.id));

  return (
    <>
      <div>
        {/* TITLE */}
        <div>
          <h1 className="section-title">Đã lưu</h1>
          <p className="mt-2 max-w-[640px] text-body text-muted">
            Tin và tìm kiếm bạn giữ lại để xem sau. Giá và phí có thể đã thay đổi kể từ lần bạn lưu.
          </p>
        </div>

        {/* TABS */}
        <div className="mt-7 flex items-center gap-4 border-b border-[#E5E7EB]">
          <button
            type="button"
            aria-pressed={activeTab === 'listings'}
            onClick={() => setActiveTab('listings')}
            className={`relative flex min-h-12 items-center gap-2 pb-3.5 text-sm font-medium transition-colors ${
              activeTab === 'listings' ? 'text-[#193158]' : 'text-[#667085] hover:text-[#193158]'
            }`}
          >
            Tin đã lưu
            <span
              className={`rounded-[6px] px-1.5 py-0.5 text-caption font-medium tabular-nums ${
                activeTab === 'listings'
                  ? 'bg-[#EEF3FA] text-[#254E8C]'
                  : 'bg-[#F4F5F7] text-[#667085]'
              }`}
            >
              {listings.length}
            </span>
            {activeTab === 'listings' && (
              <span className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#FDCB27]" />
            )}
          </button>

          <button
            type="button"
            aria-pressed={activeTab === 'searches'}
            onClick={() => setActiveTab('searches')}
            className={`relative flex min-h-12 items-center gap-2 pb-3.5 text-sm font-medium transition-colors ${
              activeTab === 'searches' ? 'text-[#193158]' : 'text-[#667085] hover:text-[#193158]'
            }`}
          >
            Tìm kiếm đã lưu
            <span
              className={`rounded-[6px] px-1.5 py-0.5 text-caption tabular-nums ${
                activeTab === 'searches'
                  ? 'bg-[#EEF3FA] font-medium text-[#254E8C]'
                  : 'bg-[#F4F5F7] text-[#667085]'
              }`}
            >
              {searches.length}
            </span>
            {activeTab === 'searches' && (
              <span className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#FDCB27]" />
            )}
          </button>
        </div>

        {/* LISTINGS TAB CONTENT */}
        {(activeTab === 'listings' || activeTab === 'searches') && (
          <section
            aria-label="Tin đã lưu"
            className={activeTab === 'searches' ? 'hidden' : 'block'}
          >
            {/* COMPARE SELECTION BAR */}
            <CompareBar
              selectedCount={selectedCompareItems.length}
              totalCount={listings.length}
              maxCount={3}
              onClear={handleClearCompare}
              onCompare={() => setIsCompareOpen(true)}
            />

            <p role="status" className={feedback ? 'mt-3 text-sm text-navy' : 'sr-only'}>
              {feedback}
            </p>
            {/* SAVED LISTINGS GRID */}
            {listings.length > 0 ? (
              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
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
              <div className="mt-12 rounded-xl border border-dashed border-[#D4DAE3] p-12 text-center">
                <p className="text-base font-medium text-[#202938]">
                  Bạn chưa lưu tin cho thuê nào
                </p>
                <p className="mt-1 text-sm text-[#667085]">
                  Khám phá các phòng trọ, căn hộ và bấm biểu tượng bookmark để lưu lại.
                </p>
                <Link
                  href="/search"
                  className="mt-4 inline-flex items-center rounded-lg bg-[#193158] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#254E8C]"
                >
                  Tìm nhà ngay
                </Link>
              </div>
            )}
          </section>
        )}

        {/* SAVED SEARCHES SECTION */}
        <section
          aria-label="Tìm kiếm đã lưu"
          className={`mt-6 pb-8 ${activeTab === 'searches' ? 'block' : 'hidden'}`}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-[22px] font-semibold tracking-[-0.01em] text-[#193158]">
                Tìm kiếm đã lưu
              </h2>
              <p className="mt-1.5 max-w-[600px] text-sm leading-[21px] text-[#667085]">
                Bộ lọc được giữ nguyên như lúc bạn lưu. Thông báo chỉ gửi khi có tin mới khớp bộ
                lọc; bản dựng này chưa gửi thông báo thật.
              </p>
            </div>
            <Link
              href="/search"
              className="flex shrink-0 items-center gap-1.5 self-start rounded-[8px] border border-[#D4DAE3] bg-white px-3.5 py-2.5 text-sm font-medium text-[#193158] transition-colors hover:border-[#193158] sm:self-auto"
            >
              <BookmarkPlus size={15} />
              Lưu tìm kiếm mới
            </Link>
          </div>

          <div className="mt-5">
            {searches.length > 0 ? (
              searches.map((item, index) => (
                <SavedSearchRow
                  key={item.id}
                  item={item}
                  isLast={index === searches.length - 1}
                  onDelete={() => handleDeleteSearch(item.id)}
                  onToggleNotification={() => handleToggleNotification(item.id)}
                />
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-[#D4DAE3] p-8 text-center text-sm text-[#667085]">
                Chưa có tìm kiếm nào được lưu.
              </div>
            )}
          </div>

          <p className="mt-5 flex items-start gap-2 text-caption leading-[18px] text-muted">
            <Info size={13} className="mt-0.5 shrink-0" />
            <span>
              Giá, phí và tình trạng còn trống do người đăng cập nhật. DWELL không tự thay đổi bộ
              lọc bạn đã lưu.
            </span>
          </p>
        </section>
      </div>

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
