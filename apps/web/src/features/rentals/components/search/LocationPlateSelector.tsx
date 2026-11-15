'use client';

import { useEffect, useRef, useState, useId, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  X,
} from '@/components/ui/icons';
import {
  findProvince,
  normalizeRegion,
  VIETNAM_PROVINCES,
  type WardOption,
} from '../../data/administrative-units';
import styles from './LocationPlateSelector.module.css';

const wardsCache = new Map<string, WardOption[]>();

export function LocationPlateSelector({
  province = '',
  mobilePresentation = 'sheet',
  ward = '',
  areas = [],
  label = 'Địa điểm',
}: {
  province?: string;
  mobilePresentation?: 'sheet' | 'dropdown';
  ward?: string;
  areas?: { district: string; province: string }[];
  label?: string;
}) {
  const id = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [isMobileSheet, setIsMobileSheet] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobileSheet(mql.matches && mobilePresentation === 'sheet');
    sync();
    mql.addEventListener('change', sync);
    return () => mql.removeEventListener('change', sync);
  }, [mobilePresentation]);
  const [selectedProvince, setSelectedProvince] = useState(province);
  const [selectedWard, setSelectedWard] = useState(ward);

  // Sync with prop changes if parent URL updates (render-phase update)
  const [prevProps, setPrevProps] = useState({ province, ward });
  if (prevProps.province !== province || prevProps.ward !== ward) {
    setPrevProps({ province, ward });
    setSelectedProvince(province);
    setSelectedWard(ward);
  }

  // drillProvince: null -> shows Province list (Level 1); string -> shows Ward list of that province (Level 2)
  const [drillProvince, setDrillProvince] = useState<string | null>(null);

  const [provinceSearch, setProvinceSearch] = useState('');
  const [wardSearch, setWardSearch] = useState('');

  const [wards, setWards] = useState<WardOption[]>(() => {
    return drillProvince ? wardsCache.get(drillProvince) || [] : [];
  });
  const [loadingWards, setLoadingWards] = useState(false);

  // Synchronize with external events from sidebar filter
  useEffect(() => {
    const handleProvinceChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ province: string; preserveWard?: boolean }>;
      if (customEvent.detail && typeof customEvent.detail.province === 'string') {
        const next = customEvent.detail.province;
        setSelectedProvince(next);
        if (!customEvent.detail.preserveWard) {
          setSelectedWard('');
        }
      }
    };

    const handleWardChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ ward: string }>;
      if (customEvent.detail && typeof customEvent.detail.ward === 'string') {
        setSelectedWard(customEvent.detail.ward);
      }
    };

    window.addEventListener('dwell:province-change', handleProvinceChange);
    window.addEventListener('dwell:ward-change', handleWardChange);
    return () => {
      window.removeEventListener('dwell:province-change', handleProvinceChange);
      window.removeEventListener('dwell:ward-change', handleWardChange);
    };
  }, []);

  // Fetch wards whenever drillProvince changes and not cached
  useEffect(() => {
    if (!drillProvince) {
      return;
    }
    const cached = wardsCache.get(drillProvince);
    if (cached) {
      queueMicrotask(() => {
        setWards(cached);
        setLoadingWards(false);
      });
      return;
    }

    let isSubscribed = true;
    queueMicrotask(() => {
      if (isSubscribed) setLoadingWards(true);
    });

    fetch(`/api/administrative-units?province=${encodeURIComponent(drillProvince)}`)
      .then((res) => res.json())
      .then((resData) => {
        if (isSubscribed && resData.success && Array.isArray(resData.data)) {
          wardsCache.set(drillProvince, resData.data);
          setWards(resData.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isSubscribed) setLoadingWards(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [drillProvince]);

  // Close popup when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && !hostRef.current?.contains(target) && !popupRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Focus search input when open or drilling down on desktop/fine-pointer devices only
  useEffect(() => {
    if (open && window.matchMedia('(pointer: fine)').matches) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus({ preventScroll: true });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [open, drillProvince]);

  function handleToggleOpen() {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        setDrillProvince(null);
        setProvinceSearch('');
        setWardSearch('');
      }
      return next;
    });
  }

  // Click checkbox/row in Level 1: selects province directly
  function handleSelectProvinceDirect(provName: string) {
    if (selectedProvince === provName && !selectedWard) {
      // Toggle off if already selected as whole
      setSelectedProvince('');
      setSelectedWard('');
      window.dispatchEvent(new CustomEvent('dwell:province-change', { detail: { province: '' } }));
      window.dispatchEvent(new CustomEvent('dwell:ward-change', { detail: { ward: '' } }));
      return;
    }

    setSelectedProvince(provName);
    setSelectedWard('');
    window.dispatchEvent(
      new CustomEvent('dwell:province-change', { detail: { province: provName } }),
    );
    window.dispatchEvent(new CustomEvent('dwell:ward-change', { detail: { ward: '' } }));
  }

  // Click > arrow in Level 1: drills down to Wards (Level 2)
  function handleDrillDownProvince(provName: string) {
    const cached = wardsCache.get(provName);
    if (cached) {
      setWards(cached);
      setLoadingWards(false);
    } else {
      setWards([]);
      setLoadingWards(true);
    }
    setDrillProvince(provName);
    setWardSearch('');
  }

  // Click < back button in Level 2: returns to Province list (Level 1)
  function handleBackToProvinces() {
    setDrillProvince(null);
    setProvinceSearch('');
  }

  // Click ward in Level 2
  function handleSelectWard(wardName: string) {
    if (!drillProvince) return;
    setSelectedProvince(drillProvince);
    setSelectedWard(wardName);
    window.dispatchEvent(
      new CustomEvent('dwell:province-change', {
        detail: { province: drillProvince, preserveWard: true },
      }),
    );
    window.dispatchEvent(new CustomEvent('dwell:ward-change', { detail: { ward: wardName } }));
  }

  // Click "Xóa tất cả"
  function handleClearAll() {
    setSelectedProvince('');
    setSelectedWard('');
    setDrillProvince(null);
    setProvinceSearch('');
    setWardSearch('');
    window.dispatchEvent(new CustomEvent('dwell:province-change', { detail: { province: '' } }));
    window.dispatchEvent(new CustomEvent('dwell:ward-change', { detail: { ward: '' } }));
  }

  // Filter provinces
  const filteredProvinces = useMemo(() => {
    if (!provinceSearch.trim()) return VIETNAM_PROVINCES;
    const query = normalizeRegion(provinceSearch);
    return VIETNAM_PROVINCES.filter((p) => {
      const norm = normalizeRegion(p.name);
      return norm.includes(query) || p.name.toLowerCase().includes(provinceSearch.toLowerCase());
    });
  }, [provinceSearch]);

  // Filter wards (including active district/area options for that province)
  const combinedWards = useMemo(() => {
    if (!drillProvince) return wards;
    const extraNames = Array.from(
      new Set([
        ...areas
          .filter((a) => {
            const p = findProvince(a.province);
            return (p ? p.name : a.province) === drillProvince && a.district !== drillProvince;
          })
          .map((a) => a.district),
        ...(selectedProvince === drillProvince && selectedWard ? [selectedWard] : []),
      ]),
    ).filter((name) => !wards.some((w) => w.name === name));

    return [
      ...extraNames.map((name) => ({
        code: `area-${name}`,
        name,
        provinceCode: '',
      })),
      ...wards,
    ];
  }, [drillProvince, selectedProvince, selectedWard, areas, wards]);

  const filteredWards = useMemo(() => {
    if (!wardSearch.trim()) return combinedWards;
    const query = normalizeRegion(wardSearch);
    return combinedWards.filter((w) => {
      const norm = normalizeRegion(w.name);
      return norm.includes(query) || w.name.toLowerCase().includes(wardSearch.toLowerCase());
    });
  }, [combinedWards, wardSearch]);

  // Display text on the trigger button
  const displayLabel = useMemo(() => {
    if (!selectedProvince && !selectedWard) return 'Tất cả tỉnh/thành';
    const shortProv = selectedProvince.replace(/^Thành phố /, 'TP. ');
    if (selectedWard && selectedProvince) {
      return `${selectedWard}, ${shortProv}`;
    }
    return selectedProvince || selectedWard || 'Tất cả tỉnh/thành';
  }, [selectedProvince, selectedWard]);

  return (
    <div
      ref={hostRef}
      className={`${styles.field} ${mobilePresentation === 'dropdown' ? styles.mobileDropdown : ''} ${styles.variantPlate} ${open ? styles.fieldOpen : ''}`}
      onClick={(event) => {
        const target = event.target as Element;
        if (target.closest('[data-location-popup]') || triggerRef.current?.contains(target)) return;
        handleToggleOpen();
        triggerRef.current?.focus();
      }}
    >
      <span id={`${id}-label`} className={styles.label}>
        {label}
      </span>

      {/* Hidden inputs for native form submission */}
      <input type="hidden" name="province" value={selectedProvince} />
      <input type="hidden" name="ward" value={selectedWard} />

      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        role="combobox"
        aria-labelledby={`${id}-label ${id}-value`}
        aria-controls={`${id}-popup`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={handleToggleOpen}
      >
        <span className={styles.valueWrap}>
          <MapPin size={17} className={styles.icon} />
          <span id={`${id}-value`} className={styles.value}>
            {displayLabel}
          </span>
        </span>
        <ChevronDown size={16} className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} />
      </button>

      {/* Dropdown / Bottom-Sheet Popup */}
      {(() => {
        const popupContent = (
          <>
            <div
              aria-hidden="true"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
              }}
              className={`${styles.backdrop} ${open ? styles.backdropOpen : ''}`}
            />
            <div
              ref={popupRef}
              id={`${id}-popup`}
              role="dialog"
              aria-label="Chọn địa điểm"
              aria-hidden={!open}
              className={`${styles.popup} ${open ? styles.popupOpen : ''}`}
              data-location-popup
            >
              {/* ================= LEVEL 1: DANH SÁCH TỈNH / THÀNH ================= */}
              {!drillProvince && (
                <div>
                  {/* Header: "Địa điểm" + "Xóa tất cả" + Đóng (mobile) */}
                  <div className="mb-2 flex items-center justify-between border-b border-border/70 pb-2">
                    <span className="text-sm font-bold text-navy">Địa điểm</span>
                    <div className="flex items-center gap-2">
                      {(selectedProvince || selectedWard) && (
                        <button
                          type="button"
                          onClick={handleClearAll}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          Xóa tất cả
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Đóng chọn địa điểm"
                        onClick={() => setOpen(false)}
                        className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-navy sm:hidden"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Search Box */}
                  <div className="flex items-center gap-2 px-2.5 py-2 sm:py-1.5 mb-2 rounded-lg border border-blue-500 bg-surface/50">
                    <Search size={15} className="text-muted shrink-0" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Tìm kiếm"
                      value={provinceSearch}
                      onChange={(e) => setProvinceSearch(e.target.value)}
                      className="w-full text-base sm:text-xs outline-none bg-transparent text-ink placeholder:text-muted"
                    />
                    {provinceSearch && (
                      <button
                        type="button"
                        onClick={() => setProvinceSearch('')}
                        className="shrink-0"
                      >
                        <X size={14} className="text-muted hover:text-ink" />
                      </button>
                    )}
                  </div>

                  {/* List of Provinces */}
                  <ul className={styles.optionsList} role="listbox">
                    {filteredProvinces.map((prov) => {
                      const isProvMatch = selectedProvince === prov.name;
                      const isChecked = isProvMatch;

                      return (
                        <li
                          key={prov.code}
                          className="flex items-center justify-between py-2.5 sm:py-2 px-2 rounded-lg hover:bg-surface/80 transition-colors"
                        >
                          {/* Left: Checkbox + Name */}
                          <div
                            className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer select-none"
                            onClick={() => handleSelectProvinceDirect(prov.name)}
                          >
                            <div
                              className={`size-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                                isChecked
                                  ? 'bg-blue-600 border-blue-600 text-white'
                                  : 'border-muted/50 bg-white hover:border-blue-500'
                              }`}
                            >
                              {isChecked && <Check size={12} strokeWidth={3} />}
                            </div>
                            <span className="text-[13px] sm:text-xs text-ink truncate font-medium">
                              {prov.name}
                              {isProvMatch && !selectedWard && (
                                <span className="text-muted font-normal ml-1.5 text-[11px]">
                                  Tất cả
                                </span>
                              )}
                              {isProvMatch && selectedWard && (
                                <span className="text-blue-600 font-normal ml-1.5 text-[11px]">
                                  ({selectedWard})
                                </span>
                              )}
                            </span>
                          </div>

                          {/* Right: > button to drill down into wards */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDrillDownProvince(prov.name);
                            }}
                            className="size-8 sm:size-7 rounded-full flex items-center justify-center text-muted hover:text-navy hover:bg-surface transition-colors ml-2 shrink-0"
                            title={`Xem xã / phường tại ${prov.name}`}
                            aria-label={`Xem xã phường tại ${prov.name}`}
                          >
                            <ChevronRight size={16} />
                          </button>
                        </li>
                      );
                    })}

                    {filteredProvinces.length === 0 && (
                      <li className="py-6 text-center text-xs text-muted">
                        Không tìm thấy tỉnh / thành nào
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* ================= LEVEL 2: DANH SÁCH XÃ / PHƯỜNG ================= */}
              {drillProvince && (
                <div>
                  {/* Header: < Back button + Province Name */}
                  <div className="flex items-center gap-2 pb-2 mb-2 border-b border-border/70">
                    <button
                      type="button"
                      onClick={handleBackToProvinces}
                      className="size-7 rounded-md flex items-center justify-center text-muted hover:text-navy hover:bg-surface transition-colors shrink-0"
                      aria-label="Quay lại danh sách tỉnh thành"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <span className="font-bold text-navy text-sm truncate">{drillProvince}</span>
                  </div>

                  {/* Search Box */}
                  <div className="flex items-center gap-2 px-2.5 py-2 sm:py-1.5 mb-2 rounded-lg border border-blue-500 bg-surface/50">
                    <Search size={15} className="text-muted shrink-0" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Tìm kiếm"
                      value={wardSearch}
                      onChange={(e) => setWardSearch(e.target.value)}
                      className="w-full text-base sm:text-xs outline-none bg-transparent text-ink placeholder:text-muted"
                    />
                    {wardSearch && (
                      <button type="button" onClick={() => setWardSearch('')} className="shrink-0">
                        <X size={14} className="text-muted hover:text-ink" />
                      </button>
                    )}
                  </div>

                  {/* Wards Loading State */}
                  {loadingWards ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted">
                      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-navy border-t-transparent" />
                      <span>Đang tải danh sách xã/phường...</span>
                    </div>
                  ) : (
                    <ul className={styles.optionsList} role="listbox">
                      {/* Option: Tất cả */}
                      <li
                        className="flex items-center gap-2.5 py-2 px-2 rounded-lg hover:bg-surface/80 cursor-pointer select-none transition-colors"
                        onClick={() => handleSelectWard('')}
                      >
                        <div
                          className={`size-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                            selectedProvince === drillProvince && !selectedWard
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'border-muted/50 bg-white hover:border-blue-500'
                          }`}
                        >
                          {selectedProvince === drillProvince && !selectedWard && (
                            <Check size={12} strokeWidth={3} />
                          )}
                        </div>
                        <span className="text-xs text-ink font-medium">Tất cả</span>
                      </li>

                      {/* List of Wards */}
                      {filteredWards.map((w) => {
                        const isSelected =
                          selectedProvince === drillProvince && selectedWard === w.name;

                        return (
                          <li
                            key={w.code}
                            className="flex items-center gap-2.5 py-2 px-2 rounded-lg hover:bg-surface/80 cursor-pointer select-none transition-colors"
                            onClick={() => handleSelectWard(w.name)}
                          >
                            <div
                              className={`size-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                                isSelected
                                  ? 'bg-blue-600 border-blue-600 text-white'
                                  : 'border-muted/50 bg-white hover:border-blue-500'
                              }`}
                            >
                              {isSelected && <Check size={12} strokeWidth={3} />}
                            </div>
                            <span className="text-xs text-ink truncate font-medium">{w.name}</span>
                          </li>
                        );
                      })}

                      {filteredWards.length === 0 && (
                        <li className="py-6 text-center text-xs text-muted">
                          Không tìm thấy xã / phường nào
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </>
        );
        return isMobileSheet && typeof document !== 'undefined'
          ? createPortal(popupContent, document.body)
          : popupContent;
      })()}
    </div>
  );
}
