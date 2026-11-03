'use client';
import { UserRole } from '@dwell/types';
import { useDemoSession, initials } from '@/lib/demo-session';
import { RoleLink } from '@/components/session/RoleLink';
import { MAIN_NAVIGATION } from '@/config/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';
import { AccountMenu } from './AccountMenu';
import { MobileNavigation } from '@/components/layout/MobileNavigation';

export function Header({ activeNav }: { activeNav?: string }) {
  const { session } = useDemoSession();
  const user = session ? { name: session.name, initials: initials(session.name) } : undefined;
  const navItems = user
    ? [
        { href: '/search', label: 'Tìm nhà' },
        { href: '/saved', label: 'Đã lưu' },
        { href: '/account/search', label: 'Gần công ty' },
      ]
    : MAIN_NAVIGATION;

  return (
    <header className="relative z-30 bg-navy text-white">
      <div className="page-container flex h-[68px] items-center justify-between gap-2">
        <div className="flex items-center gap-9">
          <Link href="/" aria-label="Dwell — Trang chủ">
            <Image
              src="/brand/logo-reverse.png"
              alt="DWELL"
              width={88}
              height={40}
              priority
              className="h-9 w-auto"
            />
          </Link>
          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-7 text-[14px] xl:flex"
          >
            {navItems.map((item, i) => {
              const isActive = activeNav ? item.href === activeNav : i === 0;
              if (item.href === '/account/search')
                return (
                  <RoleLink
                    key={item.href}
                    role={UserRole.TENANT}
                    href={item.href}
                    className="flex h-[68px] items-center text-white/80 hover:text-white"
                  >
                    {item.label}
                  </RoleLink>
                );
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex h-[68px] items-center transition-colors ${
                    isActive ? 'font-medium text-white' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-[17px] h-[2px] bg-[#FDCB27]" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <WorkspaceSwitcher />
          {user ? (
            <AccountMenu />
          ) : (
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
          )}
          <RoleLink
            role={UserRole.LANDLORD}
            href="/landlord"
            className={`hidden sm:flex items-center gap-1.5 rounded-[8px] bg-[#FDCB27] px-3 py-2.5 text-[13.5px] sm:px-4 font-semibold text-[#193158] transition-colors hover:bg-[#F5BE10]`}
          >
            <Plus size={15} />
            <span className="hidden sm:inline">Đăng tin cho thuê</span>
            <span className="sm:hidden">Đăng tin</span>
          </RoleLink>
          <MobileNavigation items={navItems} authenticated={Boolean(user)} />
        </div>
      </div>
    </header>
  );
}
