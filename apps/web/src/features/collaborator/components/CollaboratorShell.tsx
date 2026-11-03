'use client';
import Image from 'next/image';
import { WorkspaceSwitcher } from '@/components/layout/WorkspaceSwitcher';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  CalendarDays,
  History,
  Settings,
} from '@/components/ui/icons';
import { useCollaboration } from './CollaborationProvider';
import { CURRENT_COLLABORATOR_ID } from '../config';
import type { PreviewMode } from '../types';
const navigation = [
  ['/collaborator', 'Tổng quan', LayoutDashboard],
  ['/collaborator/jobs', 'Công việc của tôi', ClipboardList],
  ['/collaborator/schedule', 'Lịch dẫn khách', CalendarDays],
  ['/collaborator/history', 'Lịch sử công việc', History],
  ['/collaborator/settings', 'Cài đặt tài khoản', Settings],
] as const;
export function DataModeSelect() {
  const { mode, setMode } = useCollaboration();
  return (
    <label className="flex items-center gap-2 text-xs">
      <span className="hidden text-white/70 sm:inline">Dữ liệu mẫu</span>
      <select
        aria-label="Chế độ dữ liệu mẫu cộng tác viên"
        className="max-w-28 rounded-md border border-white/30 bg-navy px-2 py-1.5 text-xs text-white"
        value={mode}
        onChange={(e) => setMode(e.target.value as PreviewMode)}
      >
        <option value="data">Đầy đủ</option>
        <option value="loading">Đang tải</option>
        <option value="empty">Trống</option>
        <option value="error">Lỗi tải</option>
      </select>
    </label>
  );
}
export function CollaboratorShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { profiles, assignments, viewings, snapshot, mode } = useCollaboration();
  const profile = profiles.find((p) => p.id === CURRENT_COLLABORATOR_ID)!;
  const mine = assignments.filter((a) => a.collaboratorId === profile.id);
  const today = viewings.filter(
    (v) => mine.some((a) => a.id === v.assignmentId) && v.at.slice(0, 10) === snapshot.slice(0, 10),
  );
  return (
    <div className="collaboration-workspace min-h-dvh bg-canvas text-navy">
      <header className="flex min-h-[68px] flex-wrap items-center justify-between gap-3 bg-navy px-5 py-3 text-white">
        <div className="flex items-center gap-3">
          <Link href="/" aria-label="Dwell — Trang chủ">
            <Image
              src="/brand/logo-reverse.png"
              alt="Dwell"
              width={80}
              height={38}
              className="h-8 w-auto"
              priority
            />
          </Link>
          <span className="border-l border-white/20 pl-3 text-xs font-medium sm:text-sm">
            Khu vực cộng tác viên
          </span>
        </div>
        <div className="flex items-center gap-3">
          <WorkspaceSwitcher />
          <DataModeSelect />
          <span className="flex size-9 items-center justify-center rounded-full bg-white/15 text-xs font-semibold">
            TQ
          </span>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold">{profile.name}</p>
            <p className="text-xs text-white/70">{profile.id}</p>
          </div>
        </div>
      </header>
      <div className="grid lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="flex min-w-0 flex-col border-b border-border bg-white lg:min-h-[calc(100dvh-68px)] lg:border-r lg:border-b-0">
          <nav
            aria-label="Điều hướng cộng tác viên"
            className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:overflow-visible"
          >
            {navigation.map(([href, label, Icon]) => {
              const active = href === '/collaborator' ? path === href : path.startsWith(href);
              const count =
                mode !== 'data'
                  ? 0
                  : href.endsWith('jobs')
                    ? mine.filter((a) => a.status === 'pending_acceptance').length
                    : href.endsWith('schedule')
                      ? today.length
                      : 0;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm ${active ? 'bg-slate-50 font-semibold' : 'text-muted hover:bg-slate-50'}`}
                >
                  <Icon size={15} />
                  {label}
                  {count > 0 && (
                    <span className="ml-auto rounded bg-info-soft px-1.5 text-xs text-info">
                      {count}
                    </span>
                  )}
                  {active && <span className="ml-auto size-1.5 rounded-full bg-gold" />}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto hidden p-3 lg:block">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-muted">Trạng thái nhận việc</p>
              <p
                className={`mt-2 text-xs font-medium ${profile.approval !== 'approved' ? 'text-error' : profile.ready ? 'text-success' : 'text-warning'}`}
              >
                ●{' '}
                {profile.approval !== 'approved'
                  ? 'Tạm ngừng quyền'
                  : profile.ready
                    ? 'Đang nhận việc'
                    : 'Tạm không nhận việc'}
              </p>
              <Link href="/collaborator/settings" className="mt-2 inline-block text-xs">
                Cài đặt lịch sẵn sàng →
              </Link>
            </div>
          </div>
        </aside>
        <div className="flex min-w-0 flex-col">
          <main
            id="noi-dung"
            className="mx-auto w-full max-w-[1280px] min-w-0 flex-1 px-4 py-7 sm:px-7 lg:px-12 xl:px-[76px]"
          >
            {children}
          </main>
          <footer className="border-t border-border px-5 py-6 text-xs leading-5 text-muted lg:px-[76px]">
            Bản dựng giao diện · Công việc, lịch hẹn và thông tin liên hệ trong khu vực này là dữ
            liệu mẫu.
          </footer>
        </div>
      </div>
    </div>
  );
}
