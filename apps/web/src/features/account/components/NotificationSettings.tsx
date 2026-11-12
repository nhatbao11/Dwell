'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { UserRole } from '@dwell/types';
import { useSession } from '@/lib/auth-session';
import { useToast } from '@/components/providers/ToastProvider';
import { Bell } from '@/components/ui/icons';
import { SettingsSection } from './SettingsSection';

const changedEvent = 'dwell:notification-preferences';
const defaults = [true, true, false];

const ROLE_NOTIFICATION_OPTIONS: Record<string, { label: string; description: string }[]> = {
  [UserRole.TENANT]: [
    {
      label: 'Chủ nhà trả lời tin nhắn',
      description: 'Nhận qua email và thông báo trong DWELL khi có phản hồi mới.',
    },
    {
      label: 'Cập nhật lịch xem phòng',
      description: 'Thông báo khi lịch hẹn được xác nhận, đổi giờ hoặc hủy.',
    },
    {
      label: 'Tin đã lưu thay đổi giá hoặc phí',
      description: 'Cập nhật khi phòng bạn đã lưu điều chỉnh giá thuê.',
    },
  ],
  [UserRole.LANDLORD]: [
    {
      label: 'Tin nhắn và liên hệ mới từ người thuê',
      description: 'Nhận thông báo khi có người thuê nhắn tin hoặc đặt lịch xem phòng.',
    },
    {
      label: 'Cập nhật lịch hẹn xem phòng',
      description: 'Thông báo khi người thuê đề xuất đổi giờ hoặc xác nhận lịch hẹn.',
    },
    {
      label: 'Trạng thái kiểm duyệt tin đăng',
      description: 'Nhận thông báo khi tin đăng được duyệt hoặc cần bổ sung thông tin.',
    },
  ],
  [UserRole.ADMIN]: [
    {
      label: 'Tin đăng mới chờ kiểm duyệt',
      description: 'Thông báo khi có tin đăng mới hoặc bản chỉnh sửa cần duyệt.',
    },
    {
      label: 'Cảnh báo bảo mật và phân quyền',
      description: 'Thông báo khi có thay đổi vai trò hoặc khóa tài khoản hệ thống.',
    },
    {
      label: 'Phản hồi mới từ người dùng',
      description: 'Nhận thông báo khi người thuê hoặc chủ nhà gửi phản hồi.',
    },
  ],
};

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(changedEvent, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(changedEvent, callback);
  };
}
const serverSnapshot = () => '';

export function NotificationSettings() {
  const { session } = useSession();
  const roleKey = session?.role || UserRole.TENANT;
  const storageKey = `dwell:account:notification-preferences:${roleKey.toLowerCase()}`;
  const snapshot = useCallback(() => {
    try {
      return localStorage.getItem(storageKey) || '';
    } catch {
      return '';
    }
  }, [storageKey]);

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
  const options = ROLE_NOTIFICATION_OPTIONS[roleKey] || ROLE_NOTIFICATION_OPTIONS[UserRole.TENANT];
  const toggle = useCallback(
    (index: number) => {
      const next = values.map((value, current) => (current === index ? !value : value));
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        window.dispatchEvent(new Event(changedEvent));
        notify({
          id: 'notification-preferences',
          message: 'Đã lưu cài đặt thông báo.',
        });
      } catch {
        notify({
          id: 'notification-preferences',
          tone: 'error',
          message: 'Không lưu được cài đặt.',
        });
      }
    },
    [values, storageKey, notify],
  );
  return (
    <SettingsSection
      id="notification-settings"
      icon={Bell}
      title="Cài đặt thông báo"
      description="Chọn loại cập nhật bạn muốn nhận trên không gian làm việc hiện tại."
      note="Tùy chọn thông báo được lưu trên trình duyệt này. Tắt thông báo không ẩn tin nhắn hay thay đổi lịch hẹn."
    >
      <div className="divide-y divide-border">
        {options.map(({ label, description }, index) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 px-3.5 py-2.5 sm:gap-4 sm:px-5 sm:py-3"
          >
            <div className="min-w-0">
              <p
                id={`notification-label-${index}`}
                className="text-[13.5px] font-medium text-ink sm:text-sm"
              >
                {label}
              </p>
              <p className="mt-0.5 text-xs text-muted sm:mt-1 sm:text-sm">{description}</p>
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
