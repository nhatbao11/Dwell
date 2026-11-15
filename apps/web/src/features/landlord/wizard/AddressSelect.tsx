import { useEffect, useId, useRef, useState } from 'react';
import type { AdministrativeUnit } from '@dwell/types';
import { Check, ChevronDown, Search, X } from '@/components/ui/icons';
import { FieldError } from '@/components/ui/FieldError';
import styles from './StepOne.module.css';

const searchKey = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd');
export function AddressSelect({
  label,
  value,
  options,
  onChange,
  disabled,
  loading,
  error,
}: {
  label: string;
  value: string;
  options: AdministrativeUnit[];
  onChange: (unit: AdministrativeUnit) => void;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
}) {
  const id = useId();
  const host = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const filtered = options.filter((option) =>
    searchKey(`${option.name} ${option.code}`).includes(searchKey(query)),
  );
  useEffect(() => {
    if (!open) return;
    if (window.matchMedia('(min-width: 640px)').matches) {
      search.current?.focus();
    }
    const outside = (event: PointerEvent) => {
      if (!host.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => {
    host.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);
  function select(unit: AdministrativeUnit) {
    onChange(unit);
    setOpen(false);
    trigger.current?.focus();
  }
  return (
    <div
      ref={host}
      className={styles.addressSelect}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <label id={`${id}-label`} htmlFor={id} className={styles.selectLabel}>
        {label} <span className="text-error">*</span>
      </label>
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        aria-labelledby={`${id}-label`}
        aria-controls={`${id}-options`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        disabled={disabled || loading}
        className={styles.selectTrigger}
        onClick={() => {
          const nextOpen = !open;
          setOpen(nextOpen);
          setQuery('');
          if (nextOpen) {
            const selectedIdx = options.findIndex((u) => u.name === value);
            setActive(selectedIdx >= 0 ? selectedIdx : 0);
          }
        }}
        onKeyDown={(event) => {
          if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault();
            setOpen(true);
            setQuery('');
            setActive(0);
          }
        }}
      >
        <span className={value ? '' : 'text-subtle'}>
          {loading ? 'Đang tải danh mục…' : value || `Chọn ${label.toLowerCase()}`}
        </span>
        <ChevronDown size={15} />
      </button>
      <div
        aria-hidden="true"
        data-open={open ? 'true' : 'false'}
        onClick={() => setOpen(false)}
        className={styles.selectBackdrop}
      />
      <div
        aria-hidden={!open}
        data-open={open ? 'true' : 'false'}
        className={styles.selectPopup}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
            trigger.current?.focus();
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setActive((index) =>
              Math.max(
                0,
                Math.min(filtered.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)),
              ),
            );
          }
          if (event.key === 'Enter') {
            event.preventDefault();
            if (filtered[active]) select(filtered[active]);
          }
        }}
      >
        <div className={styles.selectMobileHeader}>
          <div className={styles.selectHandle}>
            <span />
          </div>
          <div className={styles.selectHeaderRow}>
            <strong>Chọn {label.toLowerCase()}</strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng danh sách"
              className="icon-button -mr-1.5 size-9"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className={styles.selectSearch}>
          <Search size={16} />
          <input
            ref={search}
            role="searchbox"
            tabIndex={open ? 0 : -1}
            aria-label={`Tìm ${label.toLowerCase()}`}
            aria-controls={`${id}-options`}
            aria-activedescendant={filtered[active] ? `${id}-${filtered[active].code}` : undefined}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            placeholder="Tìm theo tên hoặc mã…"
          />
        </div>
        <ul
          id={`${id}-options`}
          role="listbox"
          aria-labelledby={`${id}-label`}
          className={styles.selectOptions}
        >
          {filtered.map((unit, index) => (
            <li
              key={unit.code}
              id={`${id}-${unit.code}`}
              role="option"
              aria-selected={value === unit.name}
              data-active={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => select(unit)}
            >
              <span>{unit.name}</span>
              {value === unit.name && <Check size={15} />}
            </li>
          ))}
          {!filtered.length && (
            <li className={styles.noOptions}>Không tìm thấy địa danh phù hợp.</li>
          )}
        </ul>
        <p className={styles.selectCount}>{filtered.length} địa danh · Danh mục hành chính mới</p>
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
