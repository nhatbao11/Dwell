'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookmarkPlus, Info } from 'lucide-react';
import type { SavedListingItem, SavedSearchItem } from './types';
import { CompareBar } from './components/saved/CompareBar';
import { SavedListingCard } from './components/saved/SavedListingCard';
import { SavedSearchRow } from './components/saved/SavedSearchRow';
import { CompareModal } from './components/saved/CompareModal';
import { ContactModal } from './components/saved/ContactModal';

interface SavedPageViewProps {
  initialListings: SavedListingItem[];
  initialSearches: SavedSearchItem[];
}

export function SavedPageView({ initialListings, initialSearches }: SavedPageViewProps) {
  const [activeTab, setActiveTab] = useState<'listings' | 'searches'>('listings');
  const [listings, setListings] = useState<SavedListingItem[]>(initialListings);
  const [searches, setSearches] = useState<SavedSearchItem[]>(initialSearches);

  // Default selection matching mockup (cards 1 and 2 are selected)
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>(() =>
    initialListings.filter((item) => item.defaultCompare).map((item) => item.id),
  );

  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [contactingItem, setContactingItem] = useState<SavedListingItem | null>(null);

  // Toggle compare selection (max 3)
  const handleToggleCompare = (id: string) => {
    setSelectedCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        alert('Bạn chỉ có thể chọn tối đa 3 căn để so sánh cùng lúc.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleClearCompare = () => {
    setSelectedCompareIds([]);
  };

  const handleUnsave = (id: string) => {
    setListings((prev) => prev.filter((item) => item.id !== id));
    setSelectedCompareIds((prev) => prev.filter((item) => item !== id));
  };

  const handleDeleteSearch = (id: string) => {
    setSearches((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleNotification = (id: string) => {
    setSearches((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, notificationsEnabled: !item.notificationsEnabled } : item,
      ),
    );
  };

  const selectedCompareItems = listings.filter((item) => selectedCompareIds.includes(item.id));

  return (
    <main id="noi-dung" className="min-h-screen bg-white">
      <div className="mx-auto max-w-[1216px] px-6">
        {/* TITLE */}
        <div className="pt-9">
          <h1 className="text-[30px] font-semibold leading-[38px] tracking-[-0.014em] text-[#193158]">
            Đã lưu
          </h1>
          <p className="mt-2 max-w-[640px] text-[14px] leading-[22px] text-[#667085]">
            Tin và tìm kiếm bạn giữ lại để xem sau. Giá và phí có thể đã thay đổi kể từ lần bạn lưu.
          </p>
        </div>

        {/* TABS */}
        <div className="mt-7 flex items-center gap-8 border-b border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => setActiveTab('listings')}
            className={`relative flex items-center gap-2 pb-3.5 text-[14.5px] font-medium transition-colors ${
              activeTab === 'listings' ? 'text-[#193158]' : 'text-[#667085] hover:text-[#193158]'
            }`}
          >
            Tin đã lưu
            <span
              className={`rounded-[6px] px-1.5 py-0.5 text-[11.5px] font-medium tabular-nums ${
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
            onClick={() => setActiveTab('searches')}
            className={`relative flex items-center gap-2 pb-3.5 text-[14.5px] font-medium transition-colors ${
              activeTab === 'searches' ? 'text-[#193158]' : 'text-[#667085] hover:text-[#193158]'
            }`}
          >
            Tìm kiếm đã lưu
            <span
              className={`rounded-[6px] px-1.5 py-0.5 text-[11.5px] tabular-nums ${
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
              selectedCount={selectedCompareIds.length}
              totalCount={listings.length}
              maxCount={3}
              onClear={handleClearCompare}
              onCompare={() => setIsCompareOpen(true)}
            />

            {/* SAVED LISTINGS GRID */}
            {listings.length > 0 ? (
              <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
                  Khám phá các phòng trọ, căn hộ và bấm biểu tượng trái tim để lưu lại.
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
          className={`mt-14 border-t border-[#E5E7EB] pt-8 pb-16 ${
            activeTab === 'listings' ? 'block' : 'block'
          }`}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-[22px] font-semibold tracking-[-0.01em] text-[#193158]">
                Tìm kiếm đã lưu
              </h2>
              <p className="mt-1.5 max-w-[600px] text-[13.5px] leading-[21px] text-[#667085]">
                Bộ lọc được giữ nguyên như lúc bạn lưu. Thông báo chỉ gửi khi có tin mới khớp bộ
                lọc; bản dựng này chưa gửi thông báo thật.
              </p>
            </div>
            <Link
              href="/search"
              className="flex shrink-0 items-center gap-1.5 self-start rounded-[8px] border border-[#D4DAE3] bg-white px-3.5 py-2.5 text-[13.5px] font-medium text-[#193158] transition-colors hover:border-[#193158] sm:self-auto"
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

          <p className="mt-5 flex items-start gap-2 text-[12px] leading-[18px] text-[#98A2B3]">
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
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        items={selectedCompareItems}
      />

      {/* Contact Landlord Modal */}
      <ContactModal item={contactingItem} onClose={() => setContactingItem(null)} />
    </main>
  );
}
