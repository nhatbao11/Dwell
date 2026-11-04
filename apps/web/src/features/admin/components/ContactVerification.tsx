import type { AccessUser } from '@dwell/types';
import { Badge } from './AdminUI';
/** Contact verification is not identity/KYC verification. */
export function ContactVerification({
  user,
}: {
  user: Pick<AccessUser, 'emailVerifiedAt' | 'phoneVerifiedAt'>;
}) {
  const both = Boolean(user.emailVerifiedAt && user.phoneVerifiedAt);
  const some = Boolean(user.emailVerifiedAt || user.phoneVerifiedAt);
  return (
    <span title="Xác minh email và số điện thoại; không phải xác minh danh tính">
      <Badge tone={both ? 'success' : some ? 'warning' : 'neutral'}>
        {both ? 'Đã xác minh liên hệ' : some ? 'Xác minh một phần' : 'Chưa xác minh'}
      </Badge>
    </span>
  );
}
