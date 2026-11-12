'use client';

import { useState } from 'react';
import { UserRole } from '@dwell/types';
import { useSession, initials } from '@/lib/auth-session';
import { ROLE_LABELS } from '@/lib/auth-navigation';
import { DialogAction } from '@/components/ui/DialogAction';
import { UserRound, ShieldCheck, LockKeyhole, ArrowUpRight } from '@/components/ui/icons';
import type { AccountProfile } from './types';
import { SettingsSection, AccountDetailRow } from './components/SettingsSection';
import { ProfileEditor } from './components/ProfileEditor';
import { PasswordEditor } from './components/PasswordEditor';
import { NotificationSettings } from './components/NotificationSettings';

function formatPhoneDisplay(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

export function AccountSettingsView({ profile: initialProfile }: { profile?: AccountProfile }) {
  const { session } = useSession();
  const [passwordStatus, setPasswordStatus] = useState<string | null>(null);

  const fullName = session?.name || initialProfile?.fullName || 'Người dùng Dwell';
  const rawPhone = session?.phone || '0912345678';
  const rawEmail = session?.email || '';
  const emailDisplay = session?.email || initialProfile?.emailLabel || 'Chưa cập nhật';
  const phoneDisplay = session?.phone
    ? formatPhoneDisplay(session.phone)
    : initialProfile?.phoneLabel || 'Chưa cập nhật';
  const avatarInitials = initials(fullName);
  const rolesLabel = session?.roles?.length
    ? session.roles.map((role) => ROLE_LABELS[role] || role).join(', ')
    : 'Thành viên';
  const activeRole = session?.role;

  return (
    <>
      <h1 className="section-title">Cài đặt tài khoản</h1>
      <p className="mt-1 hidden text-body text-muted sm:mt-2 sm:block">
        Quản lý thông tin cá nhân, mật khẩu bảo mật và tùy chọn sử dụng trên Dwell.
      </p>
      <div className="mt-4 space-y-3.5 sm:mt-6 sm:space-y-4">
        <SettingsSection
          id="personal-information"
          icon={UserRound}
          title="Thông tin cá nhân"
          description="Họ tên và số điện thoại dùng thống nhất trên các không gian làm việc của bạn."
          action={
            <ProfileEditor
              initialName={fullName}
              initialPhone={rawPhone}
              email={rawEmail || undefined}
            />
          }
          note="Khi thay đổi số điện thoại, trạng thái xác minh số điện thoại sẽ được đặt lại."
        >
          <div className="flex items-center gap-3 border-b border-border px-3.5 py-3 sm:gap-4 sm:px-5 sm:py-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-navy text-base font-semibold text-white sm:size-16 sm:text-xl">
              {avatarInitials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy sm:font-medium">{fullName}</p>
              <p className="mt-0.5 text-xs text-muted sm:mt-1 sm:text-sm">
                Vai trò: <span className="font-medium text-navy">{rolesLabel}</span>
              </p>
            </div>
          </div>
          <dl>
            <AccountDetailRow label="Họ và tên">{fullName}</AccountDetailRow>
            <AccountDetailRow label="Email đăng nhập">{emailDisplay}</AccountDetailRow>
            <AccountDetailRow label="Số điện thoại">{phoneDisplay}</AccountDetailRow>
          </dl>
        </SettingsSection>

        <SettingsSection
          id="account-security"
          icon={ShieldCheck}
          title="Bảo mật tài khoản"
          description="Phương thức đăng nhập và quản lý mật khẩu tài khoản."
          action={
            <PasswordEditor onUpdated={() => setPasswordStatus('Vừa cập nhật trong phiên này')} />
          }
          note="Khi đổi mật khẩu, hệ thống sẽ tự động đăng xuất khỏi các thiết bị khác để bảo vệ tài khoản của bạn."
        >
          <dl>
            <AccountDetailRow label="Phương thức đăng nhập">Email và mật khẩu</AccountDetailRow>
            <AccountDetailRow label="Mật khẩu">
              {passwordStatus || 'Đang hoạt động (tối thiểu 15 ký tự)'}
            </AccountDetailRow>
            <AccountDetailRow label="Phiên hiện tại">
              Phiên đăng nhập DWELL hiện tại
            </AccountDetailRow>
          </dl>
        </SettingsSection>

        <NotificationSettings />

        <SettingsSection
          id="account-privacy"
          icon={LockKeyhole}
          title="Quyền riêng tư"
          description="Cách thông tin tài khoản của bạn được hiển thị trên hệ thống."
          action={
            <DialogAction
              label={
                <>
                  <span>Chính sách quyền riêng tư</span>
                  <ArrowUpRight size={15} />
                </>
              }
              title="Chính sách quyền riêng tư"
              className="button-outline text-sm"
            >
              <p className="text-body text-muted">
                Dwell cam kết bảo mật thông tin định danh cá nhân. Email đăng nhập không hiển thị
                công khai; tên hiển thị và số điện thoại chỉ được chia sẻ trong ngữ cảnh liên hệ
                thuê phòng hoặc quản trị hệ thống.
              </p>
            </DialogAction>
          }
          note="Tài khoản dùng chung cho mọi vai trò được cấp phép trên Dwell."
        >
          <div className="divide-y divide-border">
            <div className="py-4">
              <h3 className="mb-2 px-4 text-caption font-medium tracking-wide text-muted uppercase sm:px-5">
                {activeRole === UserRole.ADMIN
                  ? 'Hiển thị trong nhật ký quản trị'
                  : activeRole === UserRole.LANDLORD
                    ? 'Người thuê nhìn thấy khi liên hệ'
                    : 'Chủ nhà nhìn thấy khi bạn liên hệ'}
              </h3>
              <dl>
                <AccountDetailRow label="Tên hiển thị">{fullName}</AccountDetailRow>
                <AccountDetailRow label="Số điện thoại">{phoneDisplay}</AccountDetailRow>
              </dl>
            </div>
            <div className="py-4">
              <h3 className="mb-2 px-4 text-caption font-medium tracking-wide text-muted uppercase sm:px-5">
                Bảo mật nội bộ
              </h3>
              <dl>
                <AccountDetailRow label="Email">
                  Chỉ dùng để đăng nhập, khôi phục mật khẩu và nhận thông báo hệ thống
                </AccountDetailRow>
                <AccountDetailRow label="Phiên đăng nhập">
                  Mã hóa và kiểm soát độc lập trên từng thiết bị
                </AccountDetailRow>
              </dl>
            </div>
          </div>
        </SettingsSection>
      </div>
    </>
  );
}
