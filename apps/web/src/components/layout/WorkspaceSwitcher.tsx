'use client';
import { useRef } from 'react';
import Link from 'next/link';
import { UserRole } from '@dwell/types';
import { ArrowRightLeft } from '@/components/ui/icons';
import { RoleLink } from '@/components/session/RoleLink';
export function WorkspaceSwitcher() {
  const ref = useRef<HTMLDetailsElement>(null);
  const close = () => {
    if (ref.current) ref.current.open = false;
  };
  return (
    <details
      ref={ref}
      className="mobile-navigation relative shrink-0"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          close();
          ref.current?.querySelector('summary')?.focus();
        }
      }}
    >
      <summary
        aria-label="Chuyển khu vực"
        className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-2 text-sm text-white hover:bg-white/10"
      >
        <ArrowRightLeft size={18} />
        <span className="hidden sm:inline">Khu vực</span>
      </summary>
      <nav
        aria-label="Chuyển khu vực trải nghiệm"
        className="fixed top-[76px] right-3 z-[80] max-h-[calc(100dvh-90px)] w-64 overflow-auto rounded-xl border border-border bg-white p-2 text-navy shadow-xl sm:absolute sm:top-full sm:right-0 sm:mt-2"
      >
        <p className="border-b border-border px-3 py-2 text-xs text-muted">
          Trải nghiệm dữ liệu mẫu
        </p>
        <RoleLink
          role={UserRole.TENANT}
          href="/account"
          onNavigate={close}
          className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-surface"
        >
          Người thuê
        </RoleLink>
        <RoleLink
          role={UserRole.LANDLORD}
          href="/landlord"
          onNavigate={close}
          className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-surface"
        >
          Chủ nhà
        </RoleLink>
        {[
          ['/admin/users', 'Quản trị viên'],
          ['/collaborator', 'Cộng tác viên'],
          ['/explore', 'Tất cả chức năng'],
          ['/', 'Về trang chủ'],
        ].map(([href, label]) => (
          <Link
            key={href}
            href={href}
            onClick={close}
            className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-surface"
          >
            {label}
          </Link>
        ))}
      </nav>
    </details>
  );
}
