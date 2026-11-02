import { PreviewAction } from '@/components/ui/PreviewAction';
import type { AccountProfile } from './types';
import { SettingsSection, AccountDetailRow } from './components/SettingsSection';
import { ProfileEditor } from './components/ProfileEditor';
import { PasswordEditor } from './components/PasswordEditor';
import { NotificationSettings } from './components/NotificationSettings';

export function AccountSettingsView({ profile }: { profile: AccountProfile }) {
  return (
    <>
      <h1 className="section-title">Cài đặt tài khoản</h1>
      <p className="mt-2 text-body text-muted">
        Thông tin dùng chung cho cả hai vai trò thuê và cho thuê trên cùng một tài khoản.
      </p>
      <p className="mt-3 text-caption text-muted">
        Tài khoản mẫu · Các thông tin bên dưới chỉ để minh họa giao diện.
      </p>
      <div className="mt-6 space-y-5">
        <SettingsSection
          id="personal-information"
          title="Thông tin cá nhân"
          description="Tên, email và số điện thoại dùng khi liên hệ về căn nhà."
          action={<ProfileEditor initialName={profile.fullName} />}
          note="Thay đổi email hoặc số điện thoại cần xác minh lại. DWELL không tự gắn nhãn xác minh cho tài khoản."
        >
          <div className="flex items-center gap-4 px-5 py-5">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#eef3fa] text-lg font-semibold text-navy">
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
          title="Quyền riêng tư"
          description="Thông tin chủ nhà nhìn thấy khi bạn liên hệ."
          action={
            <PreviewAction
              label="Chính sách quyền riêng tư"
              title="Chính sách quyền riêng tư"
              className="account-text-action"
            />
          }
          note="Tài khoản dùng chung cho vai trò thuê và cho thuê. Thông tin tài khoản được dùng thống nhất ở cả hai phía."
        >
          <div className="grid gap-6 p-5 xl:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold text-navy">Chủ nhà thấy</h3>
              <dl>
                <AccountDetailRow label="Tên hiển thị">{profile.fullName}</AccountDetailRow>
                <AccountDetailRow label="Số điện thoại">{profile.phoneLabel}</AccountDetailRow>
              </dl>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-navy">Không công khai</h3>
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
    </>
  );
}
