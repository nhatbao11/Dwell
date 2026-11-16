'use client';

import { useEffect, useRef, useState } from 'react';
import { UserRole } from '@dwell/types';
import { RoleLink } from '@/components/session/RoleLink';
import { PostListingLink } from '@/components/session/PostListingLink';
import { ArrowUpRight, Menu, X } from '@/components/ui/icons';
import type { LucideIcon } from '@/components/ui/icons';
import Link from 'next/link';

interface NavigationItem {
  href: string;
  label: string;
}
export function MobileNavigation({
  items,
  authenticated = false,
  action,
}: {
  items: NavigationItem[];
  authenticated?: boolean;
  action: NavigationItem & { role: UserRole; icon: LucideIcon };
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const ActionIcon = action.icon;

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="hidden sm:block xl:hidden">
      <button
        type="button"
        aria-label="Menu điều hướng"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="icon-button text-white"
      >
        {open ? <X size={21} /> : <Menu size={21} />}
      </button>
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-[65] bg-navy/45 backdrop-blur-[1px] transition-[opacity,visibility] duration-260 ease-out ${
          open
            ? 'visible pointer-events-auto opacity-100'
            : 'invisible pointer-events-none opacity-0'
        }`}
      />
      <nav
        aria-label="Điều hướng di động"
        aria-hidden={!open}
        className={`fixed inset-x-0 bottom-0 z-[70] max-h-[82dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-border bg-white px-4 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-navy shadow-[0_-12px_36px_rgba(14,33,64,0.22)] transition-[transform,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-6 ${
          open
            ? 'visible pointer-events-auto translate-y-0'
            : 'invisible pointer-events-none translate-y-full'
        }`}
      >
        <div aria-hidden="true" className="mx-auto mb-2 h-1 w-9 rounded-full bg-[#D4DAE3]" />
        <div className="mb-1 flex items-center justify-between border-b border-border pb-2">
          <span className="text-sm font-semibold text-navy">Danh mục điều hướng</span>
          <button
            type="button"
            aria-label="Đóng menu điều hướng"
            onClick={() => setOpen(false)}
            className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-navy"
          >
            <X size={18} />
          </button>
        </div>
        {items.map((item) =>
          item.href === '/account/search' ? (
            <RoleLink
              key={item.href}
              role={UserRole.TENANT}
              href={item.href}
              onNavigate={() => setOpen(false)}
              className="flex min-h-11 items-center justify-between gap-3 border-b border-border/70 text-sm font-medium text-navy hover:text-info"
            >
              <span>{item.label}</span>
              <ArrowUpRight size={15} className="shrink-0 text-muted" />
            </RoleLink>
          ) : (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center justify-between gap-3 border-b border-border/70 text-sm font-medium text-navy hover:text-info"
            >
              <span>{item.label}</span>
              <ArrowUpRight size={15} className="shrink-0 text-muted" />
            </Link>
          ),
        )}
        {action.href === '/landlord/listings/new' ? (
          <PostListingLink
            onNavigate={() => setOpen(false)}
            className="mt-3.5 flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-[13.5px] font-semibold text-navy sm:hidden"
          >
            <ActionIcon size={16} />
            {action.label}
          </PostListingLink>
        ) : (
          <RoleLink
            role={action.role}
            href={action.href}
            onNavigate={() => setOpen(false)}
            className="mt-3.5 flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-[13.5px] font-semibold text-navy sm:hidden"
          >
            <ActionIcon size={16} />
            {action.label}
          </RoleLink>
        )}
        {!authenticated && (
          <div className="grid grid-cols-2 gap-2.5 pt-3 md:hidden">
            <Link
              href="/login"
              className="flex min-h-10 items-center justify-center rounded-lg border border-border px-3 text-[13px] font-medium text-navy transition-colors hover:bg-surface"
              onClick={() => setOpen(false)}
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="flex min-h-10 items-center justify-center rounded-lg bg-navy px-3 text-[13px] font-semibold text-white transition-colors hover:bg-navy/90"
              onClick={() => setOpen(false)}
            >
              Đăng ký
            </Link>
          </div>
        )}
      </nav>
    </div>
  );
}
