'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Bell } from '@/components/ui/icons';
import { SettingsSection } from './SettingsSection';

const storageKey = 'dwell:account:notification-preferences';
const changedEvent = 'dwell:notification-preferences';
const defaults = [true, true, false];
const options = [
  'Chủ nhà trả lời tin nhắn',
  'Cập nhật lịch xem phòng',
  'Tin đã lưu thay đổi giá hoặc phí',
];
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(changedEvent, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(changedEvent, callback);
  };
}
const serverSnapshot = () => '';
function snapshot() {
  try {
    return localStorage.getItem(storageKey) || '';
  } catch {
    return '';
  }
}
export function NotificationSettings() {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const { notify } = useToast();
  let values = defaults;
  try {
    const saved: unknown = JSON.parse(raw);
    if (
      Array.isArray(saved) &&
      saved.length === 3 &&
      saved.every((value) => typeof value === 'boolean')
    )
      values = saved;
  } catch {
    /* Use defaults if storage is empty or malformed. */
  }
  const toggle = useCallback(
    (index: number) => {
      const next = values.map((value, current) => (current === index ? !value : value));
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        window.dispatchEvent(new Event(changedEvent));
        notify({
          id: 'notification-preferences',
          message: 'Đã lưu lựa chọn trên trình duyệt này.',
        });
      } catch {
        notify({
          id: 'notification-preferences',
          tone: 'error',
          message: 'Trình duyệt không cho phép lưu lựa chọn.',
        });
      }
    },
    [values, notify],
  );
  return (
    <SettingsSection
      id="notification-settings"
      icon={Bell}
      title="Cài đặt thông báo"
      description="Chọn loại cập nhật bạn muốn nhận. Lựa chọn được lưu trên trình duyệt này."
      note="Lựa chọn chỉ lưu trên trình duyệt này. Bản dựng chưa gửi email hoặc thông báo thật; tắt thông báo không ẩn tin nhắn hay thay đổi lịch hẹn."
    >
      <div className="divide-y divide-border">
        {options.map((label, index) => (
          <div key={label} className="flex items-center justify-between gap-4 px-5 py-3">
            <div className="min-w-0">
              <p id={`notification-label-${index}`} className="text-body sm:text-sm font-medium">
                {label}
              </p>
              <p className="mt-1 text-sm text-muted">Nhận qua email và thông báo trong DWELL.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={values[index]}
              aria-labelledby={`notification-label-${index}`}
              onClick={() => toggle(index)}
              className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg"
            >
              <span
                className={`relative h-6 w-11 rounded-full transition-colors ${values[index] ? 'bg-navy' : 'bg-neutral-border'}`}
              >
                <span
                  className={`absolute top-1 size-4 rounded-full transition-transform ${values[index] ? 'left-1 translate-x-5 bg-gold' : 'left-1 bg-white'}`}
                />
              </span>
            </button>
          </div>
        ))}
      </div>
    </SettingsSection>
  );
}
