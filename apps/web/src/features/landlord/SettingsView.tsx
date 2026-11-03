'use client';
import { useDemoSession, initials } from '@/lib/demo-session';
import {
  UserRound,
  UserCheck,
  ShieldCheck,
  LockKeyhole,
  Pencil,
  Trash2,
} from '@/components/ui/icons';
import { SettingsSection, AccountDetailRow } from '@/features/account/components/SettingsSection';
import { ProfileEditor } from '@/features/account/components/ProfileEditor';
import { PasswordEditor } from '@/features/account/components/PasswordEditor';
import { DialogAction } from '@/components/ui/DialogAction';
import { PageHeading } from './components/DashboardUI';
import { OwnerPreferences } from './components/OwnerPreferences';
import { DeleteAccountPreview } from './components/DeleteAccountPreview';
export function SettingsView() {
  const { session } = useDemoSession();
  const name = session?.name || 'Nguyễn Văn H.';
  const phone = session?.phone
    ? `${session.phone.slice(0, 3)} xxx ${session.phone.slice(-3)}`
    : '09xx xxx 412';
  const email = session?.email || 'hoa.nguyen@…';
  return (
    <>
      <PageHeading
        title="Cài đặt tài khoản"
        description="Quản lý thông tin cá nhân, bảo mật và các tùy chọn sử dụng tài khoản DWELL."
      />
      <div className="mt-6 space-y-4">
        <SettingsSection
          id="owner-personal"
          icon={UserRound}
          title="Thông tin cá nhân"
          description="Một tài khoản DWELL dùng cho cả vai trò thuê và cho thuê."
          action={<ProfileEditor initialName={name} />}
          note="Email và số điện thoại đang hiển thị rút gọn. Thay đổi thông tin liên hệ cần xác minh lại qua hệ thống."
        >
          <div className="grid gap-4 px-5 py-4 sm:grid-cols-[128px_minmax(0,1fr)]">
            <div className="flex flex-col items-start gap-2 sm:items-center">
              <span className="flex size-16 items-center justify-center rounded-full bg-navy text-xl font-semibold text-white">
                {initials(name)}
              </span>
              <p className="text-caption text-muted">Ảnh đại diện</p>
            </div>
            <dl>
              <AccountDetailRow label="Họ và tên">{name}</AccountDetailRow>
              <AccountDetailRow label="Email">{email}</AccountDetailRow>
              <AccountDetailRow label="Số điện thoại">{phone}</AccountDetailRow>
            </dl>
          </div>
        </SettingsSection>
        <SettingsSection
          id="owner-contact"
          icon={UserCheck}
          title="Thông tin người cho thuê"
          description="Phần người thuê thấy khi bạn trả lời liên hệ về một tin đăng."
          action={
            <DialogAction
              label={
                <>
                  <Pencil size={15} />
                  Chỉnh sửa
                </>
              }
              title="Chỉnh sửa thông tin liên hệ"
              className="button-outline text-sm"
            >
              <p className="text-body text-muted">
                Thông tin liên hệ được khai báo cho từng tin tại bước 6. Mở mục Tin đăng để chỉnh
                sửa đúng căn nhà; bản dựng chưa cập nhật hồ sơ thật.
              </p>
            </DialogAction>
          }
          note="Tư cách Chủ nhà hoặc Người được ủy quyền thuộc từng tin, không áp dụng chung cho tài khoản."
        >
          <dl>
            <AccountDetailRow label="Tên hiển thị khi liên hệ">{name}</AccountDetailRow>
            <AccountDetailRow label="Số điện thoại liên hệ">{phone}</AccountDetailRow>
            <AccountDetailRow label="Tư cách người đăng tin">
              Khai báo riêng cho từng tin ở bước 1
            </AccountDetailRow>
          </dl>
        </SettingsSection>
        <SettingsSection
          id="owner-security"
          icon={ShieldCheck}
          title="Bảo mật tài khoản"
          description="Cách bạn đăng nhập và bảo vệ tài khoản DWELL."
          action={<PasswordEditor />}
          note="Đổi mật khẩu cần xác thực mật khẩu hiện tại qua hệ thống. Bản dựng chưa thực hiện bước này."
        >
          <dl>
            <AccountDetailRow label="Phương thức đăng nhập">Email và mật khẩu</AccountDetailRow>
            <AccountDetailRow label="Mật khẩu cập nhật">12/09/2026</AccountDetailRow>
            <AccountDetailRow label="Phiên hiện tại">
              Chrome trên máy tính · TP.HCM (mẫu)
            </AccountDetailRow>
          </dl>
        </SettingsSection>
        <OwnerPreferences />
        <SettingsSection
          id="owner-privacy"
          icon={LockKeyhole}
          title="Quyền riêng tư và quản lý tài khoản"
          description="Thông tin nào người thuê thấy, và cách kết thúc tài khoản."
        >
          <div className="p-5">
            <h3 className="mb-3 text-caption font-medium uppercase tracking-wide text-muted">
              Quyền riêng tư
            </h3>
            <dl>
              <AccountDetailRow label="Người thuê thấy">
                Tên hiển thị và thông tin liên hệ khai báo cho tin. Email và địa chỉ chính xác không
                hiển thị trong bản xem trước công khai.
              </AccountDetailRow>
              <AccountDetailRow label="Chính sách">
                <DialogAction
                  label="Chính sách quyền riêng tư ↗"
                  title="Chính sách quyền riêng tư"
                  className="text-link text-sm font-medium text-navy"
                >
                  <p className="text-body text-muted">
                    Chính sách đang được hoàn thiện. Dữ liệu trong khu vực này là dữ liệu mẫu.
                  </p>
                </DialogAction>
              </AccountDetailRow>
            </dl>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-4 border-t border-border p-5">
            <div className="max-w-xl">
              <h3 className="text-sm font-medium text-navy">Yêu cầu xóa tài khoản</h3>
              <p className="mt-2 text-sm text-muted">
                Tài khoản dùng chung cho cả hai vai trò. Việc xóa cần được xác nhận và xử lý theo
                quy trình, không xóa ngay sau một lần nhấn.
              </p>
            </div>
            <DeleteAccountPreview icon={<Trash2 size={15} />} />
          </div>
        </SettingsSection>
      </div>
    </>
  );
}
