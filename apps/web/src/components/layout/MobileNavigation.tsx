'use client';

import { useRef } from 'react';
import { UserRole } from '@dwell/types';
import { RoleLink } from '@/components/session/RoleLink';
import { ArrowUpRight, Menu } from '@/components/ui/icons';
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
  action: NavigationItem & { role: UserRole };
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details
      ref={ref}
      className="mobile-navigation xl:hidden"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && ref.current) {
          ref.current.open = false;
          ref.current.querySelector('summary')?.focus();
        }
      }}
    >
      <summary aria-label="Menu điều hướng" className="icon-button text-white">
        <Menu size={23} />
      </summary>
      <nav
        aria-label="Điều hướng di động"
        className="absolute inset-x-0 top-[68px] border-t border-white/15 bg-navy px-6 py-5 shadow-xl"
      >
        {items.map((item) =>
          item.href === '/account/search' ? (
            <RoleLink
              key={item.href}
              role={UserRole.TENANT}
              href={item.href}
              onNavigate={() => {
                if (ref.current) ref.current.open = false;
              }}
              className="flex min-h-12 items-center justify-between border-b border-white/10 text-body"
            >
              {item.label}
              <ArrowUpRight size={16} />
            </RoleLink>
          ) : (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                if (ref.current) ref.current.open = false;
              }}
              className="flex min-h-12 items-center justify-between border-b border-white/10 text-body"
            >
              {item.label}
              <ArrowUpRight size={16} />
            </Link>
          ),
        )}
        <RoleLink
          role={action.role}
          href={action.href}
          onNavigate={() => {
            if (ref.current) ref.current.open = false;
          }}
          className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gold px-4 py-3 text-sm font-semibold text-navy sm:hidden"
        >
          {action.label}
          <ArrowUpRight size={16} />
        </RoleLink>
        {!authenticated && (
          <div className="flex gap-6 pt-5 md:hidden">
            <Link
              href="/login"
              className="text-link text-body"
              onClick={() => {
                if (ref.current) ref.current.open = false;
              }}
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="text-link text-body text-gold"
              onClick={() => {
                if (ref.current) ref.current.open = false;
              }}
            >
              Đăng ký
            </Link>
          </div>
        )}
      </nav>
    </details>
  );
}
