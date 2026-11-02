'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronDown, LayoutDashboard, Settings, Heart } from 'lucide-react';

export function AccountMenu({ name, initials }: { name: string; initials: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details
      ref={ref}
      className="mobile-navigation relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && ref.current) {
          ref.current.open = false;
          ref.current.querySelector('summary')?.focus();
        }
      }}
    >
      <summary
        aria-label={`Tài khoản: ${name}`}
        className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-1 hover:bg-white/10 sm:px-2"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-semibold text-navy">
          {initials}
        </span>
        <span className="hidden text-sm sm:inline">{name}</span>
        <ChevronDown size={14} className="hidden text-white/65 sm:block" />
      </summary>
      <nav
        aria-label="Menu tài khoản"
        className="fixed top-[76px] right-4 z-40 w-60 sm:absolute sm:top-full sm:right-0 sm:mt-2 rounded-xl border border-border bg-white p-2 text-navy shadow-xl"
      >
        <p className="border-b border-border px-3 py-2 text-sm text-muted">Tài khoản mẫu</p>
        {[
          { href: '/account', label: 'Tổng quan', icon: LayoutDashboard },
          { href: '/account/settings', label: 'Cài đặt tài khoản', icon: Settings },
          { href: '/saved', label: 'Đã lưu', icon: Heart },
        ].map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => {
              if (ref.current) ref.current.open = false;
            }}
            className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-surface"
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}
      </nav>
    </details>
  );
}
