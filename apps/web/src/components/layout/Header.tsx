'use client';
import { Suspense, useEffect, useState } from 'react';
import { UserRole } from '@dwell/types';
import { useSession, initials } from '@/lib/auth-session';
import { RoleLink } from '@/components/session/RoleLink';
import { PostListingLink } from '@/components/session/PostListingLink';
import { COMMON_NAVIGATION, ROLE_NAVIGATION_ACTIONS } from '@/config/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AccountMenu } from './AccountMenu';
import { MobileNavigation } from '@/components/layout/MobileNavigation';

interface NavItem {
  href: string;
  label: string;
}

function DesktopNavLinks({ items, currentNav }: { items: NavItem[]; currentNav?: string }) {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="hidden h-full items-center gap-7 text-[14px] leading-none xl:flex"
    >
      {items.map((item) => {
        const isActive = currentNav === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex h-full items-center whitespace-nowrap transition-colors ${
              isActive
                ? 'font-medium text-white'
                : 'text-white/90 hover:text-white hover:drop-shadow-[0_0_6px_rgba(255,255,255,0.24)]'
            }`}
          >
            {item.label}
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-[14px] h-0.5 rounded-full bg-gold"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function ActiveDesktopNavigation({ items, activeNav }: { items: NavItem[]; activeNav?: string }) {
  const pathname = usePathname();
  const [hash, setHash] = useState('');

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener('hashchange', updateHash);
    return () => window.removeEventListener('hashchange', updateHash);
  }, [pathname]);

  const currentNav =
    activeNav ??
    (pathname === '/search' || pathname.startsWith('/search/')
      ? '/search'
      : pathname === '/cam-nang' || pathname.startsWith('/cam-nang/')
        ? '/cam-nang'
        : pathname === '/tuyen-dung' || pathname.startsWith('/tuyen-dung/')
          ? '/tuyen-dung'
          : pathname === '/saved'
            ? '/saved'
            : pathname === '/' && hash === '#chi-phi'
              ? '/cam-nang'
              : undefined);

  return <DesktopNavLinks items={items} currentNav={currentNav} />;
}

export function Header({ activeNav, wide = false }: { activeNav?: string; wide?: boolean }) {
  const { session } = useSession();
  const user = session ? { name: session.name, initials: initials(session.name) } : undefined;
  const actionRole = session?.role ?? UserRole.LANDLORD;
  const action = ROLE_NAVIGATION_ACTIONS[actionRole];
  const ActionIcon = action.icon;
  const navigationItems = COMMON_NAVIGATION.flatMap((item) =>
    item.href === '/search' && session?.role === UserRole.TENANT
      ? [item, { href: '/saved', label: 'Đã lưu' }]
      : [item],
  );

  return (
    <header className="sticky top-0 z-40 bg-navy text-white print:hidden">
      <div
        className={`page-container flex h-[52px] items-center justify-between gap-2 sm:h-16 lg:h-[68px] ${wide ? 'max-w-[1352px]' : ''}`}
      >
        <div className="flex h-full items-center gap-6 lg:gap-9">
          <Link
            href="/"
            aria-label="Dwell — Trang chủ"
            className="flex h-full shrink-0 items-center"
          >
            <Image
              src="/brand/logo-reverse.png"
              alt="DWELL"
              width={88}
              height={40}
              priority
              className="block h-7 w-auto -translate-y-0.5 sm:h-8 lg:h-9 lg:-translate-y-1"
            />
          </Link>
          <Suspense fallback={<DesktopNavLinks items={navigationItems} currentNav={activeNav} />}>
            <ActiveDesktopNavigation items={navigationItems} activeNav={activeNav} />
          </Suspense>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {user ? (
            <AccountMenu />
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-white/25 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/10 sm:hidden"
              >
                Đăng nhập
              </Link>
              <div className="hidden items-center gap-2 sm:gap-4 md:flex">
                <Link href="/login" className="text-link text-sm text-white/85 hover:text-white">
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg border border-white/30 px-4 py-2.5 text-sm hover:bg-white/10"
                >
                  Đăng ký
                </Link>
              </div>
            </>
          )}
          {action.href === '/landlord/listings/new' ? (
            <PostListingLink className="hidden sm:flex items-center gap-1.5 rounded-[8px] bg-gold px-3 py-2.5 text-[13.5px] sm:px-4 font-semibold text-navy transition-colors hover:bg-[#F5BE10]">
              <ActionIcon size={15} />
              <span>{action.label}</span>
            </PostListingLink>
          ) : (
            <RoleLink
              role={actionRole}
              href={action.href}
              className="hidden sm:flex items-center gap-1.5 rounded-[8px] bg-gold px-3 py-2.5 text-[13.5px] sm:px-4 font-semibold text-navy transition-colors hover:bg-[#F5BE10]"
            >
              <ActionIcon size={15} />
              <span>{action.label}</span>
            </RoleLink>
          )}
          <MobileNavigation
            items={navigationItems}
            authenticated={Boolean(user)}
            action={{ ...action, role: actionRole }}
          />
        </div>
      </div>
    </header>
  );
}
