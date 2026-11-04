'use client';
import { useSession, initials } from '@/lib/auth-session';
import { DialogAction } from '@/components/ui/DialogAction';
import { UserRound, ShieldCheck, LockKeyhole, ArrowUpRight } from '@/components/ui/icons';
import type { AccountProfile } from './types';
import { SettingsSection, AccountDetailRow } from './components/SettingsSection';
import { ProfileEditor } from './components/ProfileEditor';
import { PasswordEditor } from './components/PasswordEditor';
import { NotificationSettings } from './components/NotificationSettings';

export function AccountSettingsView({ profile: initialProfile }: { profile: AccountProfile }) {
  const { session } = useSession();
  const profile = {
    ...initialProfile,
    sessionLabel: 'Phiên đăng nhập DWELL hiện tại',
    fullName: session?.name || initialProfile.fullName,
    initials: session ? initials(session.name) : initialProfile.initials,
    emailLabel: session?.email
      ? session.email.replace(/(.{2}).*(@.*)/, '$1…$2')
      : initialProfile.emailLabel,
    phoneLabel: session?.phone
      ? `${session.phone.slice(0, 3)} xxx ${session.phone.slice(-3)}`
      : initialProfile.phoneLabel,
  };
  return (
    <>
      <h1 className="section-title">Cài đặt tài khoản</h1>
      <p className="mt-2 text-body text-muted">
        Thông tin dùng chung cho cả hai vai trò thuê và cho thuê trên cùng một tài khoản.
      </p>
      <div className="mt-6 space-y-4">
        <SettingsSection
          id="personal-information"
          icon={UserRound}
          title="Thông tin cá nhân"
          description="Tên, email và số điện thoại dùng khi liên hệ về căn nhà."
          action={<ProfileEditor initialName={profile.fullName} />}
          note="Thay đổi email hoặc số điện thoại cần xác minh lại. DWELL không tự gắn nhãn xác minh cho tài khoản."
        >
          <div className="flex items-center gap-4 border-b border-border px-5 py-4">
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-navy text-xl font-semibold text-white">
              {profile.initials}
            </span>
            <div>
              <p className="text-sm font-medium">Ảnh đại diện</p>
              <p className="mt-1 text-sm text-muted">
                Chữ viết tắt từ tên hiển thị. Ảnh tải lên chưa được hỗ trợ.
              </p>
            </div>
          </div>
          <dl>
            <AccountDetailRow label="Họ và tên">{profile.fullName}</AccountDetailRow>
            <AccountDetailRow label="Email">{profile.emailLabel}</AccountDetailRow>
            <AccountDetailRow label="Số điện thoại">{profile.phoneLabel}</AccountDetailRow>
          </dl>
        </SettingsSection>
        <SettingsSection
          id="account-security"
          icon={ShieldCheck}
          title="Bảo mật tài khoản"
          description="Phương thức đăng nhập và mật khẩu đang dùng."
          action={<PasswordEditor />}
          note="Đổi mật khẩu cần xác thực mật khẩu hiện tại qua hệ thống. Bản dựng chưa thực hiện bước xác thực này."
        >
          <dl>
            <AccountDetailRow label="Phương thức đăng nhập">Email và mật khẩu</AccountDetailRow>
            <AccountDetailRow label="Mật khẩu cập nhật">
              {profile.passwordUpdatedAt}
            </AccountDetailRow>
            <AccountDetailRow label="Phiên hiện tại">{profile.sessionLabel}</AccountDetailRow>
          </dl>
        </SettingsSection>
        <NotificationSettings />
        <SettingsSection
          id="account-privacy"
          icon={LockKeyhole}
          title="Quyền riêng tư"
          description="Thông tin chủ nhà nhìn thấy khi bạn liên hệ."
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
                Chính sách đang được hoàn thiện. Dữ liệu tài khoản trong trang này là dữ liệu mẫu,
                chưa được gửi đến hệ thống.
              </p>
            </DialogAction>
          }
          note="Tài khoản dùng chung cho vai trò thuê và cho thuê. Thông tin tài khoản được dùng thống nhất ở cả hai phía."
        >
          <div className="divide-y divide-border">
            <div className="py-4">
              <h3 className="mb-2 px-5 text-caption font-medium uppercase tracking-wide text-muted">
                Chủ nhà thấy
              </h3>
              <dl>
                <AccountDetailRow label="Tên hiển thị">{profile.fullName}</AccountDetailRow>
                <AccountDetailRow label="Số điện thoại">{profile.phoneLabel}</AccountDetailRow>
              </dl>
            </div>
            <div className="py-4">
              <h3 className="mb-2 px-5 text-caption font-medium uppercase tracking-wide text-muted">
                Không công khai
              </h3>
              <dl>
                <AccountDetailRow label="Email">
                  Chỉ dùng để đăng nhập và nhận thông báo
                </AccountDetailRow>
                <AccountDetailRow label="Địa chỉ chính xác">Chưa cung cấp</AccountDetailRow>
              </dl>
            </div>
          </div>
        </SettingsSection>
      </div>
      <p className="mt-4 text-caption text-muted">
        Thông tin tài khoản được lấy từ hệ thống. Các tùy chọn chưa có API vẫn là bản xem trước.
      </p>
    </>
  );
}
