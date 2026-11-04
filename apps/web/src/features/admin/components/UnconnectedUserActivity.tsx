import {
  Bookmark,
  MessageCircle,
  CalendarDays,
  Search,
  Files,
  Eye,
  Clock3,
  Pencil,
  CalendarCheck,
} from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { DetailRows, Panel, StatCard } from './AdminUI';

const missing = 'Chưa kết nối dữ liệu';
function PendingTable({ title, columns }: { title: string; columns: string[] }) {
  return (
    <Panel title={title}>
      <div className="overflow-x-auto" role="region" aria-label={title} tabIndex={0}>
        <table className="admin-table min-w-[850px]">
          <thead>
            <tr>
              {columns.map((label) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={columns.length} className="!py-8 text-center text-muted">
                {missing}. Chưa thể xác định số lượng bản ghi.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
/** Preserve the approved template until the corresponding domain APIs exist. Never show mock records or zero counts as real data. */
export function UnconnectedUserActivity({
  kind,
}: {
  kind: 'tenant' | 'landlord' | 'conversations';
}) {
  const stats =
    kind === 'tenant'
      ? ([
          ['Tin đã lưu', Bookmark],
          ['Căn đã liên hệ', MessageCircle],
          ['Lịch xem phòng', CalendarDays],
          ['Lượt tìm kiếm', Search],
        ] as const)
      : kind === 'landlord'
        ? ([
            ['Tổng tin đăng', Files],
            ['Đang hiển thị', Eye],
            ['Chờ duyệt', Clock3],
            ['Cần chỉnh sửa', Pencil],
          ] as const)
        : ([
            ['Tổng hội thoại', MessageCircle],
            ['Chờ phản hồi', Clock3],
            ['Tổng lịch hẹn', CalendarDays],
            ['Đã xác nhận', CalendarCheck],
          ] as const);
  return (
    <div className="space-y-4">
      <Alert tone="info">
        {missing} cho{' '}
        {kind === 'tenant'
          ? 'tin đã lưu, lịch sử tìm kiếm và liên hệ'
          : kind === 'landlord'
            ? 'tin đăng, kiểm duyệt và quyền lợi đăng tin'
            : 'hội thoại và lịch xem phòng'}
        ; các chỉ số sẽ hiển thị khi chức năng được kết nối.
      </Alert>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(([label, icon]) => (
          <StatCard key={label} label={label} icon={icon} value="—" note={missing} />
        ))}
      </div>
      {kind === 'tenant' && (
        <>
          <Panel
            title="Tiêu chí tìm nhà gần đây"
            description="Tổng hợp từ lượt tìm kiếm gần nhất được ghi nhận."
          >
            <dl className="grid gap-5 p-5 sm:grid-cols-3">
              {[
                'Khu vực tìm kiếm',
                'Khoảng ngân sách',
                'Loại hình nhà',
                'Diện tích mong muốn',
                'Tiện ích đã chọn',
                'Thời điểm tìm kiếm',
              ].map((label) => (
                <div key={label}>
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="mt-1 text-sm text-muted">{missing}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <PendingTable
            title="Tin đã lưu"
            columns={['Căn nhà', 'Khu vực', 'Giá thuê', 'Ngày lưu', 'Trạng thái', 'Thao tác']}
          />
          <PendingTable
            title="Lịch sử tìm kiếm"
            columns={['Thời gian', 'Khu vực', 'Ngân sách', 'Loại hình', 'Bộ lọc khác', 'Thao tác']}
          />
        </>
      )}
      {kind === 'landlord' && (
        <>
          <Panel
            title="Quyền lợi đăng tin"
            description="Thông tin lượt đăng và quyền lợi hiện có của tài khoản."
          >
            <DetailRows
              rows={[
                'Gói đăng tin hiện tại',
                'Lượt đăng miễn phí ban đầu',
                'Lượt đăng đã sử dụng',
                'Lượt đăng còn lại',
                'Thời hạn gói',
              ].map((label) => [label, missing])}
            />
          </Panel>
          <PendingTable
            title="Danh sách tin đăng"
            columns={['Tin đăng', 'Giá thuê', 'Ngày gửi', 'Trạng thái', 'Thao tác']}
          />
        </>
      )}
      {kind === 'conversations' && (
        <>
          <PendingTable
            title="Danh sách hội thoại"
            columns={[
              'Hội thoại',
              'Tin đăng',
              'Đối phương',
              'Vai trò',
              'Trạng thái phản hồi',
              'Hoạt động gần nhất',
              'Thao tác',
            ]}
          />
          <PendingTable
            title="Danh sách lịch xem phòng"
            columns={[
              'Lịch hẹn',
              'Tin đăng',
              'Thời gian xem',
              'Người tham gia',
              'Trạng thái',
              'Thao tác',
            ]}
          />
        </>
      )}
    </div>
  );
}
