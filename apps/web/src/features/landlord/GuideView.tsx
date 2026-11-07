'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Home,
  Images,
  Wallet,
  ClipboardList,
  UserRound,
  Plus,
  CalendarDays,
  MessageSquare,
  Pencil,
} from '@/components/ui/icons';
import { STEPS } from './wizard/model';
import { PageHeading } from './components/DashboardUI';
const preparation = [
  {
    title: 'Thông tin căn nhà',
    icon: Home,
    lines: [
      'Loại hình cho thuê và địa chỉ căn nhà',
      'Diện tích và cấu trúc',
      'Nội thất và tiện ích',
    ],
  },
  {
    title: 'Hình ảnh và video thực tế',
    icon: Images,
    lines: [
      '5 góc chụp thực tế, không yêu cầu kích thước pixel tối thiểu',
      '1 video MP4/MOV dài từ 30 giây, tối đa 150 MB',
      'Rõ nét, phản ánh đúng tình trạng căn nhà',
    ],
  },
  {
    title: 'Giá thuê và các khoản phí',
    icon: Wallet,
    lines: [
      'Tiền thuê, điện, nước, Internet và phí quản lý',
      'Gửi xe, các khoản phí khác',
      'Tiền cọc và điều kiện hoàn trả',
    ],
  },
  {
    title: 'Điều kiện thuê',
    icon: ClipboardList,
    lines: [
      'Thời gian nhận phòng và thời hạn thuê',
      'Số người ở tối đa',
      'Quy định sinh hoạt thực tế',
    ],
  },
  {
    title: 'Thông tin liên hệ',
    icon: UserRound,
    lines: ['Tên người đăng và số điện thoại chính xác', 'Kiểm tra trước khi gửi'],
  },
];
const instructions = [
  [
    'Chọn Phòng trọ, Studio, Căn hộ dịch vụ hoặc Căn hộ.',
    'Chọn quận/huyện và phường/xã trong dữ liệu địa điểm mẫu.',
    'Nhập địa chỉ chi tiết và chọn tư cách Chủ nhà hoặc Người được ủy quyền.',
  ],
  [
    'Đặt tiêu đề 15–100 ký tự và mô tả ít nhất 50 ký tự.',
    'Khai báo diện tích, cấu trúc, nội thất và tiện ích có thật.',
    'Thông tin liên hệ đặt ở bước 6, không chèn vào mô tả.',
  ],
  [
    'Chọn đủ 5 góc chụp: toàn cảnh, đối diện, nhà vệ sinh, bếp/tiện ích, lối vào.',
    'Thêm video tổng quan MP4 dài từ 30 giây, tối thiểu HD 1280 × 720 px, chấp nhận quay dọc.',
    'Xác nhận nội dung phản ánh đúng căn nhà. Tệp hiện chỉ xem trước trên thiết bị.',
  ],
  [
    'Nhập tiền thuê và từng khoản phí.',
    'Chọn Cố định, Theo sử dụng, Thỏa thuận hoặc Chưa cung cấp.',
    'Tiền cọc không được cộng vào chi phí hằng tháng.',
  ],
  [
    'Chọn ngày nhận phòng và thời hạn thuê.',
    'Ghi số người ở tối đa và các quy định giờ giấc, thú cưng, nấu ăn.',
    'Điều kiện mới chỉ là thông tin do người đăng khai báo, chưa phải hợp đồng đã ký.',
  ],
  [
    'Đọc lại thông tin theo cách người thuê sẽ thấy.',
    'Quay lại sửa từng phần mà không mất dữ liệu đang nhập.',
    'Nhập tên, số điện thoại liên hệ và xác nhận quyền cho thuê.',
  ],
  [
    'Kiểm tra các mục bắt buộc còn thiếu.',
    'Bấm Gửi tin ở bước cuối để tải ảnh/video và gửi nội dung tới hệ thống duyệt.',
    'Đợi xử lý media và admin duyệt; tin chưa công khai và chưa trừ lượt ở bước này.',
  ],
];
const faqs = [
  {
    q: 'Tôi có thể lưu bản nháp khi chưa hoàn thành không?',
    a: 'Có. Lưu nháp lưu nội dung trong trình duyệt trên thiết bị và tự lưu sau khi ngừng nhập. Ảnh/video chỉ được tải lên khi bấm Gửi tin ở bước cuối; tải lại trang cần chọn lại tệp chưa gửi.',
  },
  {
    q: 'Làm thế nào để biết tin đã được duyệt?',
    a: 'Khi có hệ thống thật, trạng thái sẽ cập nhật ở mục Tin đăng và thông báo. Bản dựng hiện chỉ mô phỏng Chờ duyệt, không tự phê duyệt hay xác minh nội dung.',
  },
  {
    q: 'Tôi có thể chỉnh sửa tin sau khi đăng không?',
    a: 'Mở Tin đăng, chọn Sửa tin. Thay đổi tại đây chỉ áp dụng trong bản xem trước; API cập nhật thực tế chưa được kết nối.',
  },
  {
    q: 'Nếu tin thiếu thông tin thì sao?',
    a: 'Các trường bắt buộc được báo lỗi tại từng bước. Khoản phí chưa biết có thể để Chưa cung cấp; không nhập 0 thay cho thông tin còn thiếu.',
  },
  {
    q: 'Làm thế nào để trao đổi với người thuê?',
    a: 'Mở Tin nhắn liên hệ và chọn hội thoại đúng người thuê, đúng căn nhà. Các tin soạn mới hiện được đánh dấu minh họa, chưa gửi thật.',
  },
  {
    q: 'Tôi có thể gia hạn tin hết hạn không?',
    a: 'Mở menu thao tác của tin hết hạn và chọn Gia hạn tin. Bản dựng chuyển tin mẫu sang Chờ duyệt; chưa tạo giao dịch hoặc trừ lượt.',
  },
];
export function GuideView() {
  const [step, setStep] = useState(0);
  return (
    <>
      <PageHeading
        title="Hướng dẫn đăng tin cho thuê"
        description="Tìm hiểu cách đăng tin, quản lý căn nhà và kết nối với người thuê trên DWELL."
      />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-white p-5">
        <div>
          <h2 className="text-base font-semibold text-navy">Đăng tin dễ dàng với 7 bước</h2>
          <p className="mt-1 text-sm text-muted">
            Chuẩn bị thông tin căn nhà, hình ảnh và các khoản chi phí để bắt đầu.
          </p>
        </div>
        <Link href="/landlord/listings/new" className="button-primary">
          <Plus size={16} />
          Bắt đầu đăng tin
        </Link>
      </div>
      <section className="mt-9">
        <h2 className="text-xl font-semibold text-navy">Bạn cần chuẩn bị những gì?</h2>
        <p className="mt-2 text-sm text-muted">
          Đánh dấu để tự theo dõi, không thay đổi tiến độ đăng tin.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {preparation.map(({ title, icon: Icon, lines }, i) => (
            <label
              key={title}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-white p-4 sm:p-5 ${i === 4 ? 'md:col-span-2' : ''}`}
            >
              <input type="checkbox" className="mt-1 size-4 shrink-0 accent-navy" />
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <Icon size={18} />
                  {title}
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-muted">
                  {lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </label>
          ))}
        </div>
      </section>
      <section className="mt-9">
        <h2 className="text-xl font-semibold text-navy">Quy trình đăng tin tại DWELL</h2>
        <p className="mt-2 text-sm text-muted">
          Chọn từng bước để xem hướng dẫn và thông tin cần cung cấp.
        </p>
        <div className="mt-4 grid overflow-hidden rounded-xl border border-border bg-white lg:grid-cols-[260px_minmax(0,1fr)]">
          <div
            role="group"
            aria-label="Chọn bước hướng dẫn"
            className="flex gap-1 overflow-x-auto border-b border-border p-2 lg:flex-col lg:border-r lg:border-b-0"
          >
            {STEPS.map((name, i) => (
              <button
                type="button"
                key={name}
                aria-pressed={step === i}
                onClick={() => setStep(i)}
                className={`flex min-h-12 shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-left text-sm ${step === i ? 'bg-info-soft font-semibold text-navy' : 'text-muted'}`}
              >
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-caption ${step === i ? 'border-navy bg-navy text-white' : 'border-border'}`}
                >
                  {i + 1}
                </span>
                <span className="hidden lg:inline">{name}</span>
              </button>
            ))}
          </div>
          <div className="p-5">
            <p className="text-caption uppercase tracking-wide text-muted">
              Bước {step + 1} trên 7
            </p>
            <h3 className="mt-3 text-lg font-semibold text-navy">{STEPS[step]}</h3>
            <ul className="mt-5 list-disc space-y-3 border-t border-border pt-5 pl-5 text-sm">
              {instructions[step].map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="mt-5 rounded-lg bg-warning-soft p-3 text-sm text-[#8a5b00]">
              DWELL không mặc định công khai địa chỉ chi tiết và không tự gắn nhãn xác minh chỉ vì
              tin đã được gửi.
            </p>
          </div>
        </div>
      </section>
      <section className="mt-9">
        <h2 className="text-xl font-semibold text-navy">Sau khi đăng tin, bạn cần làm gì?</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {[
            {
              title: 'Theo dõi trạng thái tin',
              icon: ClipboardList,
              text: 'Kiểm tra tin đang hiển thị, chờ duyệt hoặc cần bổ sung.',
              href: '/landlord/listings',
              label: 'Quản lý tin đăng',
            },
            {
              title: 'Chỉnh sửa và quản lý tin',
              icon: Pencil,
              text: 'Xem, sửa, tạm ẩn hoặc gia hạn tin theo trạng thái hiện tại.',
              href: '/landlord/listings',
              label: 'Xem tin đăng',
            },
            {
              title: 'Phản hồi người thuê',
              icon: MessageSquare,
              text: 'Nhận và trả lời đúng người, đúng tin đăng.',
              href: '/landlord/messages',
              label: 'Xem tin nhắn',
            },
            {
              title: 'Hẹn xem phòng',
              icon: CalendarDays,
              text: 'Trao đổi và đề xuất thời gian trực tiếp trong hội thoại.',
              href: '/landlord/messages',
              label: 'Mở hội thoại',
            },
          ].map(({ title, icon: Icon, text, href, label }) => (
            <div key={title} className="rounded-xl border border-border bg-white p-5">
              <h3 className="flex gap-2 text-sm font-semibold text-navy">
                <Icon size={17} />
                {title}
              </h3>
              <p className="mt-3 text-sm text-muted">{text}</p>
              <Link href={href} className="text-link mt-4 text-sm font-medium text-navy">
                {label} →
              </Link>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-9">
        <h2 className="mb-4 text-xl font-semibold text-navy">Câu hỏi thường gặp</h2>
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-white">
          {faqs.map(({ q, a }) => (
            <details key={q} className="group px-5 py-3">
              <summary className="flex min-h-11 list-none items-center justify-between gap-4 text-sm font-medium text-navy">
                {q}
                <Plus size={17} className="shrink-0 transition-transform group-open:rotate-45" />
              </summary>
              <p className="pt-2 pb-3 text-sm text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>
      <div className="mt-9 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-navy p-6 text-white">
        <div>
          <h2 className="text-xl font-semibold">Sẵn sàng đăng tin trên DWELL?</h2>
          <p className="mt-2 text-sm text-white/75">
            Bắt đầu với 7 bước rõ ràng, xem lại trước khi gửi.
          </p>
        </div>
        <Link href="/landlord/listings/new" className="button-primary">
          <Plus size={16} />
          Bắt đầu đăng tin
        </Link>
      </div>
    </>
  );
}
