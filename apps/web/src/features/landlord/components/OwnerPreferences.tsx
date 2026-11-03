'use client';
import { useSyncExternalStore } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Bell } from '@/components/ui/icons';
import { SettingsSection } from '@/features/account/components/SettingsSection';
const key = 'dwell:landlord:notification-preferences';
const event = 'dwell:landlord:preferences';
const options = [
  { title: 'Tin nhắn mới', description: 'Nhận thông báo khi có người thuê gửi tin nhắn.' },
  {
    title: 'Liên hệ cần phản hồi',
    description: 'Nhận thông báo khi có liên hệ mới hoặc đang chờ trả lời.',
  },
  {
    title: 'Trạng thái tin đăng',
    description: 'Nhận thông báo khi tin được duyệt hoặc cần bổ sung.',
  },
];
function subscribe(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener(event, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(event, cb);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}
export function OwnerPreferences() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => '');
  const { notify } = useToast();
  let values = [true, true, false];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === 3 && parsed.every((v) => typeof v === 'boolean'))
      values = parsed;
  } catch {}
  return (
    <SettingsSection
      id="owner-notifications"
      icon={Bell}
      title="Cài đặt thông báo"
      description="Gửi qua email và thông báo trong DWELL khi hệ thống được kết nối."
      note="Lựa chọn chỉ lưu trên trình duyệt này, chưa gửi thông báo thật. Tắt thông báo không ẩn hội thoại hoặc thay đổi trạng thái tin."
    >
      {options.map((o, i) => (
        <div
          key={o.title}
          className="flex items-center justify-between gap-4 border-b border-border px-5 py-3 last:border-0"
        >
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-navy">{o.title}</h3>
            <p className="mt-1 text-sm text-muted">{o.description}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-label={o.title}
            aria-checked={values[i]}
            className="flex min-h-11 min-w-11 shrink-0 items-center"
            onClick={() => {
              try {
                localStorage.setItem(key, JSON.stringify(values.map((v, n) => (n === i ? !v : v))));
                window.dispatchEvent(new Event(event));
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
            }}
          >
            <span
              className={`relative h-6 w-11 rounded-full ${values[i] ? 'bg-navy' : 'bg-neutral-border'}`}
            >
              <span
                className={`absolute top-1 size-4 rounded-full bg-white transition-transform ${values[i] ? 'left-1 translate-x-5' : 'left-1'}`}
              />
            </span>
          </button>
        </div>
      ))}
    </SettingsSection>
  );
}
