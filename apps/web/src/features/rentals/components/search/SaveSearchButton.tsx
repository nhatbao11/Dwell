'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { Bookmark, Check } from 'lucide-react';

const eventName = 'dwell:saved-search';
const serverSnapshot = () => false;
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(eventName, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(eventName, callback);
  };
}
export function SaveSearchButton({ href }: { href: string }) {
  const key = `dwell:search:${href}`;
  const [error, setError] = useState('');
  const snapshot = useCallback(() => {
    try {
      return localStorage.getItem(key) === 'true';
    } catch {
      return false;
    }
  }, [key]);
  const saved = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return (
    <div>
      <button
        type="button"
        className="button-outline shrink-0"
        aria-pressed={saved}
        onClick={() => {
          try {
            if (saved) localStorage.removeItem(key);
            else localStorage.setItem(key, 'true');
            window.dispatchEvent(new Event(eventName));
            setError('');
          } catch {
            setError('Trình duyệt không cho phép lưu tìm kiếm.');
          }
        }}
      >
        {saved ? <Check size={17} /> : <Bookmark size={17} />}
        {saved ? 'Đã lưu tìm kiếm' : 'Lưu tìm kiếm'}
      </button>
      <p className="mt-1 text-caption text-muted" role="status">
        {error || 'Lưu trên trình duyệt này'}
      </p>
    </div>
  );
}
