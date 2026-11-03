import Link from 'next/link';
import type { DemoRole } from '@/lib/demo-session';
import { UserRole } from '@dwell/types';
import { RoleLink } from '@/components/session/RoleLink';
const areas: { title: string; description: string; role?: DemoRole; links: string[][] }[] = [
  {
    title: 'Người thuê',
    description:
      'Tìm nhà → xem chi tiết → lưu tin → liên hệ → đề xuất lịch xem → theo dõi → phản hồi.',
    role: UserRole.TENANT,
    links: [
      ['/account', 'Tổng quan người thuê'],
      ['/account/search', 'Tìm gần công ty'],
      ['/search', 'Tất cả phòng'],
      ['/saved', 'Tin đã lưu'],
      ['/account/messages', 'Tin nhắn liên hệ'],
      ['/account/viewings', 'Lịch xem phòng'],
      ['/account/feedback', 'Gửi phản hồi'],
      ['/account/feedback/mine', 'Phản hồi của tôi'],
      ['/account/settings', 'Cài đặt tài khoản'],
    ],
  },
  {
    title: 'Chủ nhà',
    description: 'Đăng tin → xem trước → gửi duyệt → quản lý tin → trao đổi với người thuê.',
    role: UserRole.LANDLORD,
    links: [
      ['/landlord', 'Tổng quan chủ nhà'],
      ['/landlord/listings/new', 'Đăng tin mới'],
      ['/landlord/listings', 'Quản lý tin đăng'],
      ['/landlord/messages', 'Tin nhắn chủ nhà'],
      ['/landlord/plans', 'Gói tin đăng'],
      ['/landlord/feedback', 'Gửi phản hồi'],
      ['/landlord/feedback/mine', 'Phản hồi của tôi'],
      ['/landlord/settings', 'Cài đặt chủ nhà'],
      ['/landlord/guide', 'Hướng dẫn đăng tin'],
    ],
  },
  {
    title: 'Quản trị viên',
    description: 'Tra cứu người dùng, kiểm duyệt tin, xử lý phản hồi và quản lý vận hành.',
    links: [
      ['/admin/users', 'Quản lý người dùng'],
      ['/admin/moderation', 'Kiểm duyệt tin'],
      ['/admin/appointments', 'Quản lý lịch hẹn'],
      ['/admin/services', 'Dịch vụ'],
      ['/admin/finance', 'Tài chính'],
      ['/admin/payments', 'Thanh toán'],
      ['/admin/invoices', 'Hóa đơn'],
      ['/admin/feedback', 'Phản hồi người dùng'],
      ['/admin/collaborators', 'Quản lý cộng tác viên'],
    ],
  },
  {
    title: 'Cộng tác viên',
    description: 'Nhận việc → đề xuất lịch → dẫn khách → gửi kết quả → Admin xác minh.',
    links: [
      ['/collaborator', 'Tổng quan cộng tác viên'],
      ['/collaborator/jobs', 'Công việc của tôi'],
      ['/collaborator/schedule', 'Lịch dẫn khách'],
      ['/collaborator/history', 'Lịch sử công việc'],
      ['/collaborator/settings', 'Cài đặt cộng tác viên'],
    ],
  },
];
export function ExplorePageView() {
  return (
    <>
      <main id="noi-dung" className="page-container py-8 sm:py-12">
        <p className="text-sm text-muted">Trang chủ / Khám phá</p>
        <h1 className="section-title mt-3">Bạn muốn bắt đầu ở đâu?</h1>
        <p className="mt-3 max-w-3xl text-body text-muted">
          Chọn khu vực để thử các chức năng. Khi đang thao tác, dùng nút Chuyển khu vực ở đầu trang
          để đi qua lại giữa người thuê, chủ nhà, Admin và cộng tác viên.
        </p>
        <p className="mt-3 rounded-xl border border-border bg-surface p-4 text-sm leading-6 text-muted">
          Bản trải nghiệm dùng dữ liệu mẫu. Người thuê và chủ nhà mở phiên ở màn đăng nhập; Admin và
          CTV là các không gian xem mẫu riêng, chưa có xác thực nhân sự. Chưa phát sinh thanh toán
          hoặc gửi thông báo thật.
        </p>
        <div className="mt-7 grid items-start gap-5 md:grid-cols-2">
          {areas.map((area) => (
            <section
              key={area.title}
              className="rounded-xl border border-border bg-white p-5 sm:p-6"
            >
              <h2 className="text-xl font-semibold text-navy">{area.title}</h2>
              <p className="mt-2 min-h-12 text-sm leading-6 text-muted">{area.description}</p>
              <nav
                aria-label={`Chức năng ${area.title}`}
                className="mt-4 grid gap-2 sm:grid-cols-2"
              >
                {area.links.map(([href, label]) =>
                  area.role ? (
                    <RoleLink
                      key={href}
                      role={area.role}
                      href={href}
                      className="flex min-h-11 items-center rounded-lg border border-border px-3 py-2 text-sm text-navy hover:bg-surface"
                    >
                      {label} →
                    </RoleLink>
                  ) : (
                    <Link
                      key={href}
                      href={href}
                      className="flex min-h-11 items-center rounded-lg border border-border px-3 py-2 text-sm text-navy hover:bg-surface"
                    >
                      {label} →
                    </Link>
                  ),
                )}
              </nav>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
