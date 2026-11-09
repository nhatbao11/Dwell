'use client';

import { useEffect, useRef, useState, useId, useMemo } from 'react';
import { ArrowLeft, Check, ChevronDown, MapPin, Search, X } from '@/components/ui/icons';
import {
  normalizeRegion,
  VIETNAM_PROVINCES,
  type WardOption,
} from '../../data/administrative-units';
import styles from './LocationPlateSelector.module.css';

// Client-side cache for wards by province name to avoid repeated network calls
const wardsCache = new Map<string, WardOption[]>();

export function LocationPlateSelector({
  province = '',
  ward = '',
  label = 'Tỉnh thành / Xã phường',
  onChange,
}: {
  province?: string;
  ward?: string;
  label?: string;
  onChange?: (province: string, ward: string) => void;
}) {
  const id = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [selectedProvince, setSelectedProvince] = useState(province);
  const [selectedWard, setSelectedWard] = useState(ward);

  // Tabs: 'province' | 'ward'
  const [activeTab, setActiveTab] = useState<'province' | 'ward'>('province');
  const [provinceSearch, setProvinceSearch] = useState('');
  const [wardSearch, setWardSearch] = useState('');

  const [wards, setWards] = useState<WardOption[]>(() => {
    return province ? wardsCache.get(province) || [] : [];
  });
  const [loadingWards, setLoadingWards] = useState(false);

  // Synchronize state when props change externally
  useEffect(() => {
    queueMicrotask(() => {
      setSelectedProvince(province);
      setSelectedWard(ward);
    });
  }, [province, ward]);

  // Synchronize with external events (e.g. from the sidebar filter)
  useEffect(() => {
    const handleProvinceChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ province: string }>;
      if (customEvent.detail && typeof customEvent.detail.province === 'string') {
        const next = customEvent.detail.province;
        setSelectedProvince((prev) => {
          if (prev === next) return prev;
          setSelectedWard('');
          return next;
        });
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

  // Fetch wards whenever selectedProvince changes
  useEffect(() => {
    if (!selectedProvince) {
      queueMicrotask(() => setWards([]));
      return;
    }

    if (wardsCache.has(selectedProvince)) {
      const cached = wardsCache.get(selectedProvince)!;
      queueMicrotask(() => setWards(cached));
      return;
    }

    let isSubscribed = true;
    queueMicrotask(() => {
      if (isSubscribed) setLoadingWards(true);
    });

    fetch(`/api/administrative-units?province=${encodeURIComponent(selectedProvince)}`)
      .then((res) => res.json())
      .then((resData) => {
        if (isSubscribed && resData.success && Array.isArray(resData.data)) {
          wardsCache.set(selectedProvince, resData.data);
          setWards(resData.data);
        }
      })
      .catch(() => {
        // ignore fetch error
      })
      .finally(() => {
        if (isSubscribed) setLoadingWards(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [selectedProvince]);

  // Close popup when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!hostRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Focus search input on open or tab change
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [open, activeTab]);

  function handleTriggerClick() {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        if (selectedProvince) {
          setActiveTab('ward');
        } else {
          setActiveTab('province');
        }
        setProvinceSearch('');
        setWardSearch('');
      }
      return next;
    });
  }

  function handleSelectProvince(provName: string) {
    if (!provName) {
      // Clear province & ward
      setSelectedProvince('');
      setSelectedWard('');
      setOpen(false);
      onChange?.('', '');
      window.dispatchEvent(new CustomEvent('dwell:province-change', { detail: { province: '' } }));
      window.dispatchEvent(new CustomEvent('dwell:ward-change', { detail: { ward: '' } }));
      return;
    }

    setSelectedProvince(provName);
    setSelectedWard('');
    onChange?.(provName, '');
    window.dispatchEvent(
      new CustomEvent('dwell:province-change', { detail: { province: provName } }),
    );
    window.dispatchEvent(new CustomEvent('dwell:ward-change', { detail: { ward: '' } }));

    // Automatically transition to the Ward selection tab
    setActiveTab('ward');
    setWardSearch('');
  }

  function handleSelectWard(wardName: string) {
    setSelectedWard(wardName);
    setOpen(false);
    onChange?.(selectedProvince, wardName);
    window.dispatchEvent(new CustomEvent('dwell:ward-change', { detail: { ward: wardName } }));
    triggerRef.current?.focus();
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

  // Filter wards
  const filteredWards = useMemo(() => {
    if (!wardSearch.trim()) return wards;
    const query = normalizeRegion(wardSearch);
    return wards.filter((w) => {
      const norm = normalizeRegion(w.name);
      return norm.includes(query) || w.name.toLowerCase().includes(wardSearch.toLowerCase());
    });
  }, [wards, wardSearch]);

  // Display text on the trigger button
  const displayLabel = useMemo(() => {
    if (!selectedProvince && !selectedWard) return 'Tất cả tỉnh/thành';
    const shortProv = selectedProvince.replace(/^Thành phố /, 'TP. ');
    if (selectedWard && selectedProvince) {
      return `${selectedWard}, ${shortProv}`;
    }
    return selectedProvince || selectedWard || 'Tất cả tỉnh/thành';
  }, [selectedProvince, selectedWard]);

  const shortProvince = selectedProvince.replace(/^Thành phố /, 'TP. ');

  return (
    <div
      ref={hostRef}
      className={`${styles.field} ${styles.variantPlate} ${open ? styles.fieldOpen : ''}`}
      onClick={(e) => {
        // If click was inside popup, do nothing
        if ((e.target as HTMLElement).closest(`[id$="-popup"]`)) return;
        // If click was not already handled by trigger button, trigger it
        if (!triggerRef.current?.contains(e.target as Node)) {
          handleTriggerClick();
        }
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
        onClick={(e) => {
          e.stopPropagation();
          handleTriggerClick();
        }}
      >
        <span className={styles.valueWrap}>
          <MapPin size={17} className={styles.icon} />
          <span id={`${id}-value`} className={styles.value}>
            {displayLabel}
          </span>
        </span>
        <ChevronDown size={16} className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} />
      </button>

      {/* Dropdown Popup */}
      <div
        id={`${id}-popup`}
        className={`${styles.popup} ${open ? styles.popupOpen : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Step Tabs: Tỉnh / Thành phố vs Xã / Phường */}
        <div className={styles.tabs}>
          <button
            type="button"
            className={`${styles.tabButton} ${activeTab === 'province' ? styles.tabActive : ''}`}
            onClick={() => {
              setActiveTab('province');
              setProvinceSearch('');
            }}
          >
            <span className={styles.tabNumber}>1. Tỉnh / Thành</span>
            <span className={styles.tabTitle}>{shortProvince || 'Chọn tỉnh'}</span>
          </button>

          <button
            type="button"
            disabled={!selectedProvince}
            className={`${styles.tabButton} ${activeTab === 'ward' ? styles.tabActive : ''} ${
              !selectedProvince ? styles.tabDisabled : ''
            }`}
            onClick={() => {
              if (selectedProvince) {
                setActiveTab('ward');
                setWardSearch('');
              }
            }}
          >
            <span className={styles.tabNumber}>2. Xã / Phường</span>
            <span className={styles.tabTitle}>
              {selectedProvince ? selectedWard || 'Tất cả xã/phường' : 'Chọn tỉnh trước'}
            </span>
          </button>
        </div>

        {/* Tab 1 Content: Province Selector */}
        {activeTab === 'province' && (
          <div>
            <div className={styles.searchBox}>
              <Search size={15} className={styles.searchIcon} />
              <input
                ref={searchInputRef}
                type="text"
                value={provinceSearch}
                onChange={(e) => setProvinceSearch(e.target.value)}
                placeholder="Tìm tỉnh / thành phố..."
                className={styles.searchInput}
              />
              {provinceSearch && (
                <button
                  type="button"
                  onClick={() => setProvinceSearch('')}
                  className={styles.clearSearch}
                  aria-label="Xóa tìm kiếm"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <ul className={styles.optionsList} role="listbox">
              {/* Option: Tất cả tỉnh / thành */}
              <li
                role="option"
                aria-selected={!selectedProvince}
                className={`${styles.optionItem} ${!selectedProvince ? styles.optionSelected : ''}`}
                onClick={() => handleSelectProvince('')}
              >
                <span>Tất cả tỉnh / thành</span>
                {!selectedProvince && <Check size={16} className={styles.checkIcon} />}
              </li>

              {filteredProvinces.map((prov) => {
                const isSelected = selectedProvince === prov.name;
                return (
                  <li
                    key={prov.code}
                    role="option"
                    aria-selected={isSelected}
                    className={`${styles.optionItem} ${isSelected ? styles.optionSelected : ''}`}
                    onClick={() => handleSelectProvince(prov.name)}
                  >
                    <span>{prov.name}</span>
                    {isSelected && <Check size={16} className={styles.checkIcon} />}
                  </li>
                );
              })}

              {filteredProvinces.length === 0 && (
                <li className={styles.empty}>Không tìm thấy tỉnh / thành nào</li>
              )}
            </ul>
          </div>
        )}

        {/* Tab 2 Content: Ward Selector */}
        {activeTab === 'ward' && (
          <div>
            {/* Header info showing currently selected province with switch button */}
            <div className={styles.wardBreadcrumb}>
              <span className="truncate">
                Tỉnh / Thành: <strong>{shortProvince}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('province');
                  setProvinceSearch('');
                }}
                className={styles.changeProvinceBtn}
              >
                <ArrowLeft size={12} />
                Đổi tỉnh
              </button>
            </div>

            <div className={styles.searchBox}>
              <Search size={15} className={styles.searchIcon} />
              <input
                ref={searchInputRef}
                type="text"
                value={wardSearch}
                onChange={(e) => setWardSearch(e.target.value)}
                placeholder={`Tìm xã / phường tại ${shortProvince}...`}
                className={styles.searchInput}
              />
              {wardSearch && (
                <button
                  type="button"
                  onClick={() => setWardSearch('')}
                  className={styles.clearSearch}
                  aria-label="Xóa tìm kiếm"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {loadingWards ? (
              <div className={styles.loadingWrap}>
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-navy border-t-transparent" />
                <span>Đang tải danh sách xã/phường...</span>
              </div>
            ) : (
              <ul className={styles.optionsList} role="listbox">
                {/* Option: Tất cả xã / phường tại province */}
                <li
                  role="option"
                  aria-selected={!selectedWard}
                  className={`${styles.optionItem} ${!selectedWard ? styles.optionSelected : ''}`}
                  onClick={() => handleSelectWard('')}
                >
                  <span>Tất cả xã / phường tại {shortProvince}</span>
                  {!selectedWard && <Check size={16} className={styles.checkIcon} />}
                </li>

                {filteredWards.map((w) => {
                  const isSelected = selectedWard === w.name;
                  return (
                    <li
                      key={w.code}
                      role="option"
                      aria-selected={isSelected}
                      className={`${styles.optionItem} ${isSelected ? styles.optionSelected : ''}`}
                      onClick={() => handleSelectWard(w.name)}
                    >
                      <span>{w.name}</span>
                      {isSelected && <Check size={16} className={styles.checkIcon} />}
                    </li>
                  );
                })}

                {filteredWards.length === 0 && (
                  <li className={styles.empty}>Không tìm thấy xã / phường nào</li>
                )}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
