'use client';

import { useId, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserRole } from '@dwell/types';
import { Building2, Home, ArrowRight, X } from '@/components/ui/icons';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { useSession, switchRole } from '@/lib/auth-session';
import { useToast } from '@/components/providers/ToastProvider';

const OPTIONS = [
  {
    kind: 'residential' as const,
    href: '/landlord/listings/new',
    title: 'Cho thuê nhà ở',
    badge: '5 bước',
    description:
      'Phòng trọ, căn hộ studio, căn hộ dịch vụ hoặc căn hộ chung cư với bảng kê chi phí và điều kiện sinh hoạt rõ ràng.',
    icon: Home,
  },
  {
    kind: 'commercial' as const,
    href: '/landlord/listings/new?kind=commercial',
    title: 'Cho thuê mặt bằng',
    badge: '1 bước',
    description:
      'Mặt bằng kinh doanh, cửa hàng mặt tiền, ki-ốt hoặc văn phòng nhỏ với diện tích, hiện trạng và điều kiện bàn giao.',
    icon: Building2,
  },
];

export function PostListingLink({
  children,
  className,
  ariaCurrent,
  onNavigate,
}: {
  children: ReactNode;
  className?: string;
  ariaCurrent?: 'page';
  onNavigate?: () => void;
}) {
  const { session } = useSession();
  const { notify } = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const titleId = useId();

  function selectTarget(href: string) {
    setOpen(false);
    onNavigate?.();
    if (!session) {
      router.push(`/login?next=${encodeURIComponent(href)}&role=${UserRole.LANDLORD}`);
      return;
    }
    if (!session.roles.includes(UserRole.LANDLORD)) {
      notify({
        id: `role-register-${UserRole.LANDLORD}`,
        tone: 'info',
        message: 'Cần tài khoản Chủ nhà.',
      });
      router.push(`/register?role=${UserRole.LANDLORD}&next=${encodeURIComponent(href)}`);
      return;
    }
    if (!switchRole(UserRole.LANDLORD)) return;
    router.push(href);
  }

  return (
    <>
      <Link
        href="/landlord/listings/new"
        aria-current={ariaCurrent}
        className={className}
        onClick={(event) => {
          if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          event.preventDefault();
          setOpen(true);
        }}
      >
        {children}
      </Link>
      <DialogSurface open={open} onClose={() => setOpen(false)} labelledBy={titleId}>
        <div className="p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Bắt đầu đăng tin
              </p>
              <h2 id={titleId} className="mt-1 text-lg font-semibold text-navy sm:text-xl">
                Bạn muốn đăng tin cho thuê loại hình nào?
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng lựa chọn loại tin đăng"
              className="icon-button -mt-1 -mr-1 size-9 shrink-0 text-muted hover:text-navy"
            >
              <X size={18} />
            </button>
          </div>
          <p className="mt-1.5 text-sm text-muted">
            Chọn đúng phân khúc để hệ thống hiển thị biểu mẫu và tiêu chí kiểm duyệt phù hợp.
          </p>
          <div className="mt-4 grid gap-3">
            {OPTIONS.map(({ kind, href, title, badge, description, icon: Icon }) => (
              <button
                key={kind}
                type="button"
                onClick={() => selectTarget(href)}
                className="group flex w-full items-start gap-3.5 rounded-xl border border-border bg-white p-3.5 text-left transition-all hover:border-navy hover:bg-info-soft/35 focus-visible:outline-2 focus-visible:outline-navy sm:p-4"
              >
                <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-info-soft text-navy transition-colors group-hover:bg-navy group-hover:text-gold sm:size-11">
                  <Icon size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-[15px] font-semibold text-navy sm:text-base">
                      {title}
                    </strong>
                    <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-navy group-hover:bg-white">
                      {badge}
                    </span>
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted sm:text-[13.5px]">
                    {description}
                  </span>
                  <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-navy sm:text-[13px]">
                    Chọn {title.toLowerCase()}
                    <ArrowRight
                      size={14}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </DialogSurface>
    </>
  );
}
