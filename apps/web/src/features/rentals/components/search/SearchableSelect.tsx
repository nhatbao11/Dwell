'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from '@/components/ui/icons';
import { normalizeRegion } from '../../data/administrative-units';
import styles from './SearchableSelect.module.css';

export interface SelectOption {
  value: string;
  label: string;
}

export function SearchableSelect({
  name,
  mobilePresentation = 'sheet',
  label,
  value: initialValue,
  options,
  onChange,
  icon,
  searchable = true,
  searchPlaceholder = 'Tìm kiếm...',
  placeholder = 'Tất cả',
  variant = 'plate',
  disabled = false,
  disabledPlaceholder,
  loading = false,
  loadingMessage = 'Đang tải...',
}: {
  name: string;
  mobilePresentation?: 'sheet' | 'dropdown';
  label?: string;
  value: string;
  options: SelectOption[];
  onChange?: (value: string) => void;
  icon?: ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  placeholder?: string;
  variant?: 'plate' | 'filter' | 'compact';
  disabled?: boolean;
  disabledPlaceholder?: string;
  loading?: boolean;
  loadingMessage?: string;
}) {
  const id = useId();
  const host = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [isMobileSheet, setIsMobileSheet] = useState(false);
  const [value, setValue] = useState(initialValue);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobileSheet(mql.matches && mobilePresentation === 'sheet');
    sync();
    mql.addEventListener('change', sync);
    return () => mql.removeEventListener('change', sync);
  }, [mobilePresentation]);

  // Keep internal state in sync with prop
  useEffect(() => {
    queueMicrotask(() => setValue(initialValue));
  }, [initialValue]);

  // Filter options based on user input
  const filteredOptions =
    searchable && searchTerm.trim()
      ? options.filter((opt) => {
          const normOpt = normalizeRegion(opt.label);
          const normQuery = normalizeRegion(searchTerm);
          return (
            normOpt.includes(normQuery) ||
            opt.label.toLowerCase().includes(searchTerm.toLowerCase().trim())
          );
        })
      : options;

  const selectedIndex = Math.max(
    0,
    filteredOptions.findIndex((option) => option.value === value),
  );
  const [active, setActive] = useState(selectedIndex);
  const selected = options.find((opt) => opt.value === value);

  // Close when clicked outside
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && !host.current?.contains(target) && !popupRef.current?.contains(target)) {
        setOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  // Auto focus search input on open on desktop/fine-pointer devices only, and scroll selected option into view
  useEffect(() => {
    if (!open) return;
    if (listRef.current && value) {
      const selectedEl = listRef.current.querySelector<HTMLElement>('[aria-selected="true"]');
      selectedEl?.scrollIntoView({ block: 'nearest' });
    }
    if (searchable && !disabled && window.matchMedia('(pointer: fine)').matches) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus({ preventScroll: true });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [open, searchable, disabled, value]);

  function choose(index: number) {
    const option = filteredOptions[index];
    if (!option) return;
    setValue(option.value);
    setOpen(false);
    setSearchTerm('');
    onChange?.(option.value);
    trigger.current?.focus({ preventScroll: true });
  }

  function move(step: number) {
    if (filteredOptions.length === 0) return;
    setOpen(true);
    setActive((index) => (index + step + filteredOptions.length) % filteredOptions.length);
  }

  const isFilter = variant === 'filter';
  const isCompact = variant === 'compact';
  const variantClass = isCompact
    ? styles.variantCompact
    : isFilter
      ? styles.variantFilter
      : styles.variantPlate;
  const displayLabel = loading
    ? loadingMessage
    : disabled
      ? disabledPlaceholder || placeholder
      : selected?.label || placeholder;

  return (
    <div
      ref={host}
      className={`${styles.field} ${mobilePresentation === 'dropdown' ? styles.mobileDropdown : ''} ${variantClass} ${disabled ? styles.disabled : ''}`}
      onClick={(event) => {
        const target = event.target as Element;
        if (
          disabled ||
          loading ||
          target.closest('[data-select-popup]') ||
          trigger.current?.contains(target)
        )
          return;
        trigger.current?.click();
        trigger.current?.focus();
      }}
    >
      {label && (
        <span id={`${id}-label`} className={styles.label}>
          {label}
        </span>
      )}
      <input type="hidden" name={name} value={disabled ? '' : value} />
      <button
        ref={trigger}
        type="button"
        disabled={disabled || loading}
        className={styles.trigger}
        role="combobox"
        aria-labelledby={label ? `${id}-label ${id}-value` : `${id}-value`}
        aria-controls={`${id}-options`}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => {
          if (disabled || loading) return;
          if (open) setSearchTerm('');
          setOpen((current) => !current);
          setActive(Math.max(0, selectedIndex));
        }}
        onKeyDown={(event) => {
          if (disabled || loading) return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            move(event.key === 'ArrowDown' ? 1 : -1);
          } else if (event.key === 'Enter' || event.key === ' ') {
            if (!open) {
              event.preventDefault();
              setOpen(true);
            }
          } else if (event.key === 'Escape') {
            setOpen(false);
            setSearchTerm('');
          }
        }}
      >
        <span className={styles.valueWrap}>
          {icon && <span className={styles.icon}>{icon}</span>}
          <span id={`${id}-value`} className={styles.value}>
            {displayLabel}
          </span>
        </span>
        <ChevronDown
          size={isCompact ? 14 : isFilter ? 15 : 17}
          className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
        />
      </button>

      {(() => {
        const popupNode = (
          <>
            <div
              aria-hidden="true"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                setSearchTerm('');
              }}
              className={`${styles.backdrop} ${open ? styles.backdropOpen : ''}`}
            />
            <div
              ref={popupRef}
              className={`${styles.popup} ${open ? styles.popupOpen : ''}`}
              aria-hidden={!open}
              data-select-popup
            >
              <div className={styles.mobileHeader}>
                <span>{label || placeholder}</span>
                <button
                  type="button"
                  aria-label="Đóng danh sách chọn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                    setSearchTerm('');
                  }}
                >
                  <X size={16} />
                </button>
              </div>
              {searchable && (
                <div className={styles.searchBox} onClick={(e) => e.stopPropagation()}>
                  <Search size={14} className={styles.searchIcon} />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setActive(0);
                    }}
                    placeholder={searchPlaceholder}
                    className={styles.searchInput}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                        e.preventDefault();
                        move(e.key === 'ArrowDown' ? 1 : -1);
                      } else if (e.key === 'Enter') {
                        e.preventDefault();
                        if (filteredOptions.length > 0) choose(active);
                      } else if (e.key === 'Escape') {
                        setOpen(false);
                        setSearchTerm('');
                        trigger.current?.focus();
                      }
                    }}
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      aria-label="Xóa từ khóa tìm kiếm"
                      className={styles.clearSearch}
                      onClick={() => {
                        setSearchTerm('');
                        setActive(0);
                        searchInputRef.current?.focus();
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              )}

              <ul
                ref={listRef}
                id={`${id}-options`}
                role="listbox"
                aria-label={label || placeholder}
                className={styles.optionsList}
              >
                {filteredOptions.length > 0 ? (
                  filteredOptions.map((option, index) => (
                    <li
                      key={option.value || 'all'}
                      role="option"
                      aria-selected={value === option.value}
                      data-active={active === index}
                      className={styles.optionItem}
                      onPointerEnter={() => setActive(index)}
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => choose(index)}
                    >
                      <span>{option.label}</span>
                      {value === option.value && <Check size={16} className={styles.checkIcon} />}
                    </li>
                  ))
                ) : (
                  <li className={styles.empty} role="presentation">
                    Không tìm thấy kết quả phù hợp
                  </li>
                )}
              </ul>
            </div>
          </>
        );
        return isMobileSheet && typeof document !== 'undefined'
          ? createPortal(popupNode, document.body)
          : popupNode;
      })()}
    </div>
  );
}
