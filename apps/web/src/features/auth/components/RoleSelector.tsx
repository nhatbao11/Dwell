import { UserRole } from '@dwell/types';
import { House, KeyRound } from '@/components/ui/icons';

type PublicRole = UserRole.TENANT | UserRole.LANDLORD;
export function RoleSelector({
  value,
  onChange,
}: {
  value: PublicRole;
  onChange: (role: PublicRole) => void;
}) {
  return (
    <fieldset>
      <legend className="auth-label">Bạn sẽ dùng DWELL chủ yếu để</legend>
      <div className="mt-2.5 space-y-2.5">
        {(
          [
            {
              value: UserRole.TENANT,
              icon: House,
              label: 'Tôi đang tìm nhà thuê',
              description: 'Lưu tin, lưu tìm kiếm và theo dõi phòng phù hợp.',
            },
            {
              value: UserRole.LANDLORD,
              icon: KeyRound,
              label: 'Tôi cho thuê nhà',
              description: 'Đăng tin và quản lý liên hệ từ người thuê.',
            },
          ] as const
        ).map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3.5 transition-colors hover:border-navy/40 has-checked:border-navy has-checked:bg-[#f4f7fc]"
          >
            <input
              type="radio"
              name="role"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-1 size-[18px] shrink-0 accent-navy"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">{option.label}</span>
              <span className="mt-1 block text-sm leading-6 text-muted">{option.description}</span>
            </span>
            <option.icon size={18} className="mt-1 shrink-0 text-navy/65" />
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Bắt đầu với vai trò phù hợp. Bạn chỉ truy cập những khu vực đã được cấp quyền.
      </p>
    </fieldset>
  );
}
