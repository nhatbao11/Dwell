'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from '@/components/ui/icons';

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY > 400);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      aria-label="Quay lại đầu trang"
      title="Quay lại đầu trang"
      onClick={() => {
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'instant'
            : 'smooth',
        });
      }}
      className="fixed right-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 flex size-10 items-center justify-center rounded-full border border-border bg-white/95 text-navy shadow-md transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy lg:right-5 lg:bottom-5"
    >
      <ArrowUp size={18} aria-hidden="true" />
    </button>
  );
}
