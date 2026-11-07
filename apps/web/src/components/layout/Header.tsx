'use client';
import { UserRole } from '@dwell/types';
import { useSession, initials } from '@/lib/auth-session';
import { RoleLink } from '@/components/session/RoleLink';
import { ACCOUNT_NAVIGATION, MAIN_NAVIGATION, ROLE_NAVIGATION_ACTIONS } from '@/config/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Plus } from '@/components/ui/icons';
import { AccountMenu } from './AccountMenu';
import { MobileNavigation } from '@/components/layout/MobileNavigation';

export function Header({ activeNav, wide = false }: { activeNav?: string; wide?: boolean }) {
  const { session } = useSession();
  const user = session ? { name: session.name, initials: initials(session.name) } : undefined;
  const navItems = session?.roles.includes(UserRole.TENANT) ? ACCOUNT_NAVIGATION : MAIN_NAVIGATION;
  const actionRole = session?.role ?? UserRole.LANDLORD;
  const action = ROLE_NAVIGATION_ACTIONS[actionRole];
  const ActionIcon = actionRole === UserRole.LANDLORD ? Plus : ArrowRight;

  return (
    <header className="sticky top-0 z-30 bg-navy text-white">
      <div
        className={`page-container flex h-[68px] items-center justify-between gap-2 ${wide ? 'max-w-[1352px]' : ''}`}
      >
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
                    <span className="absolute inset-x-0 bottom-[17px] h-[2px] bg-gold" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2.5">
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
            role={actionRole}
            href={action.href}
            className={`hidden sm:flex items-center gap-1.5 rounded-[8px] bg-gold px-3 py-2.5 text-[13.5px] sm:px-4 font-semibold text-navy transition-colors hover:bg-[#F5BE10]`}
          >
            <ActionIcon size={15} />
            <span>{action.label}</span>
          </RoleLink>
          <MobileNavigation
            items={navItems}
            authenticated={Boolean(user)}
            action={{ ...action, role: actionRole }}
          />
        </div>
      </div>
    </header>
  );
}
