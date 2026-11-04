'use client';
import { useEffect } from 'react';
import { refreshSession } from '@/lib/auth-session';
export function SessionLifecycle() {
  useEffect(() => {
    void refreshSession();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshSession();
    };
    document.addEventListener('visibilitychange', onVisible);
    const interval = window.setInterval(onVisible, 5 * 60 * 1000);
    const channel =
      typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('dwell-auth');
    if (channel) channel.onmessage = () => void refreshSession();
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(interval);
      channel?.close();
    };
  }, []);
  return null;
}
