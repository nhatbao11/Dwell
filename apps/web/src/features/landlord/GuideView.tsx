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
import { PostListingLink } from '@/components/session/PostListingLink';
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
      'Video MP4/MOV tùy chọn, không giới hạn thời lượng, tối đa 150 MB',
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
    'Chọn Phòng trọ, Studio, Căn hộ dịch vụ, Villa hoặc Biệt thự.',
    'Chọn tỉnh/thành phố và phường/xã/đặc khu theo đơn vị hành chính hiện hành.',
    'Nhập địa chỉ chi tiết, xác nhận ghim bản đồ và chọn tư cách Chủ nhà hoặc Người được ủy quyền.',
  ],
  [
    'Đặt tiêu đề 15–100 ký tự và mô tả ít nhất 50 ký tự.',
    'Khai báo diện tích, cấu trúc, nội thất và tiện ích có thật.',
    'Khai ngày nhận phòng, thời hạn thuê/hợp đồng, số người tối đa và quy định sinh hoạt.',
    'Thông tin liên hệ đặt ở bước 5, không chèn số điện thoại hoặc email vào mô tả.',
  ],
  [
    'Chọn đủ 5 góc chụp: toàn cảnh, đối diện, nhà vệ sinh, bếp/tiện ích, lối vào.',
    'Có thể thêm video tổng quan MP4/MOV (không bắt buộc), tối thiểu HD 1280 × 720 px, chấp nhận quay dọc.',
    'Xác nhận nội dung phản ánh đúng căn nhà thực tế; hệ thống sẽ xử lý và tối ưu tệp khi gửi tin.',
  ],
  [
    'Nhập tiền thuê và từng khoản phí.',
    'Chọn Cố định, Theo sử dụng, Thỏa thuận hoặc Chưa cung cấp.',
    'Tiền cọc không được cộng vào chi phí hằng tháng.',
  ],
  [
    'Đọc lại thông tin theo cách người thuê sẽ thấy.',
    'Quay lại sửa từng phần mà không mất dữ liệu đang nhập.',
    'Nhập tên, số điện thoại liên hệ và xác nhận quyền cho thuê.',
  ],
  [
    'Kiểm tra các mục bắt buộc còn thiếu.',
    'Bấm Gửi tin ở bước cuối để tải ảnh/video và gửi nội dung tới hệ thống duyệt.',
    'Đợi xử lý media và quản trị viên kiểm duyệt; tin chỉ trừ lượt khi bắt đầu công khai.',
  ],
];
const faqs = [
  {
    q: 'Tôi có thể lưu bản nháp khi chưa hoàn thành không?',
    a: 'Có. Nút Lưu nháp lưu nội dung trực tiếp trên trình duyệt của thiết bị bạn đang dùng. Ảnh/video tự tải lên khi sang bước 4. Lưu nháp chờ tải xong và giữ tham chiếu đến các tệp; mở lại nháp sẽ có sẵn ảnh/video đã tải.',
  },
  {
    q: 'Làm thế nào để biết tin đã được duyệt?',
    a: 'Trạng thái kiểm duyệt được cập nhật trực tiếp tại mục Tổng quan và Tin đăng. Ngay khi quản trị viên phê duyệt, tin sẽ tự động công khai cho người thuê. Bạn không cần bấm công khai thêm.',
  },
  {
    q: 'Tôi có thể chỉnh sửa tin sau khi đăng không?',
    a: 'Có. Mở mục Tin đăng, chọn Sửa tin để cập nhật nội dung, chi phí hoặc hình ảnh và gửi duyệt lại phiên bản mới mà không làm gián đoạn tin đang hiển thị.',
  },
  {
    q: 'Nếu tin thiếu thông tin thì sao?',
    a: 'Các trường bắt buộc được báo lỗi rõ tại từng bước. Khoản phí chưa xác định mức cố định có thể chọn Chưa cung cấp hoặc Thỏa thuận; không nhập 0 thay cho thông tin còn thiếu.',
  },
  {
    q: 'Làm thế nào để trao đổi và chốt lịch hẹn với người thuê?',
    a: 'Mở mục Tin nhắn liên hệ để trò chuyện trực tuyến thời gian thực và xác nhận hoặc đề xuất lịch xem phòng ngay trong cuộc hội thoại tương ứng.',
  },
  {
    q: 'Tôi có thể gia hạn hoặc tạm ẩn tin đăng không?',
    a: 'Có. Trong menu thao tác trên từng thẻ tin ở mục Tin đăng, bạn có thể Tạm ẩn, Hiện lại tin, Nhân bản hoặc Gia hạn khi tin hết thời hạn hiển thị.',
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
      <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-border bg-white p-4 sm:flex-row sm:items-center sm:p-5">
        <div>
          <h2 className="text-base font-semibold text-navy">
            Đăng tin dễ dàng với {STEPS.length} bước
          </h2>
          <p className="mt-1 text-sm text-muted">
            Chuẩn bị thông tin căn nhà, hình ảnh và các khoản chi phí để bắt đầu.
          </p>
        </div>
        <PostListingLink className="button-primary w-full shrink-0 sm:w-auto">
          <Plus size={16} />
          Bắt đầu đăng tin
        </PostListingLink>
      </div>
      <section className="mt-6 sm:mt-9">
        <h2 className="text-[16px] font-semibold text-navy sm:text-xl">
          Bạn cần chuẩn bị những gì?
        </h2>
        <p className="mt-1.5 text-[12.5px] text-muted sm:mt-2 sm:text-sm">
          Đánh dấu để tự theo dõi, không thay đổi tiến độ đăng tin.
        </p>
        <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 md:grid-cols-2">
          {preparation.map(({ title, icon: Icon, lines }, i) => (
            <label
              key={title}
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-white p-3.5 sm:gap-3 sm:p-5 ${i === 4 ? 'md:col-span-2' : ''}`}
            >
              <input type="checkbox" className="mt-1 size-4 shrink-0 accent-navy" />
              <div>
                <h3 className="flex items-center gap-2 text-[13.5px] font-semibold text-navy sm:text-sm">
                  <Icon size={16} className="sm:size-[18px]" />
                  {title}
                </h3>
                <ul className="mt-2 space-y-1.5 text-[12.5px] text-muted sm:mt-3 sm:space-y-2 sm:text-sm">
                  {lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </label>
          ))}
        </div>
      </section>
      <section className="mt-6 sm:mt-9">
        <h2 className="text-[16px] font-semibold text-navy sm:text-xl">
          Quy trình đăng tin tại DWELL
        </h2>
        <p className="mt-1.5 text-[12.5px] text-muted sm:mt-2 sm:text-sm">
          Chọn từng bước để xem hướng dẫn và thông tin cần cung cấp.
        </p>
        <div className="mt-4 grid overflow-hidden rounded-xl border border-border bg-white lg:grid-cols-[260px_minmax(0,1fr)]">
          <div
            role="group"
            aria-label="Chọn bước hướng dẫn"
            className="quick-areas flex gap-1.5 overflow-x-auto border-b border-border p-2.5 lg:flex-col lg:gap-1 lg:border-r lg:border-b-0 lg:p-2"
          >
            {STEPS.map((name, i) => (
              <button
                type="button"
                key={name}
                aria-pressed={step === i}
                onClick={() => setStep(i)}
                className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm whitespace-nowrap lg:min-h-12 lg:gap-3 lg:py-3 lg:whitespace-normal ${step === i ? 'bg-info-soft font-semibold text-navy' : 'text-muted hover:bg-surface'}`}
              >
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-caption lg:size-7 ${step === i ? 'border-navy bg-navy text-white' : 'border-border'}`}
                >
                  {i + 1}
                </span>
                <span>{name}</span>
              </button>
            ))}
          </div>
          <div className="p-3.5 sm:p-5">
            <p className="text-caption uppercase tracking-wide text-muted">
              Bước {step + 1} trên {STEPS.length}
            </p>
            <h3 className="mt-2 text-[15.5px] font-semibold text-navy sm:mt-3 sm:text-lg">
              {STEPS[step]}
            </h3>
            <ul className="mt-3.5 list-disc space-y-2 border-t border-border pt-3.5 pl-4 text-[13px] sm:mt-5 sm:space-y-3 sm:pt-5 sm:pl-5 sm:text-sm">
              {instructions[step].map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="mt-4 rounded-lg bg-warning-soft p-2.5 text-[12.5px] text-[#8a5b00] sm:mt-5 sm:p-3 sm:text-sm">
              DWELL không mặc định công khai địa chỉ chi tiết và không tự gắn nhãn xác minh chỉ vì
              tin đã được gửi.
            </p>
          </div>
        </div>
      </section>
      <section className="mt-6 sm:mt-9">
        <h2 className="text-[16px] font-semibold text-navy sm:text-xl">
          Sau khi đăng tin, bạn cần làm gì?
        </h2>
        <div className="mt-3 grid gap-3 sm:mt-4 sm:grid-cols-2 sm:gap-4">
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
            <div key={title} className="rounded-xl border border-border bg-white p-3.5 sm:p-5">
              <h3 className="flex gap-2 text-[13.5px] font-semibold text-navy sm:text-sm">
                <Icon size={16} className="sm:size-[17px]" />
                {title}
              </h3>
              <p className="mt-2 text-[12.5px] text-muted sm:mt-3 sm:text-sm">{text}</p>
              <Link
                href={href}
                className="text-link mt-2.5 text-[12.5px] font-medium text-navy sm:mt-4 sm:text-sm"
              >
                {label} →
              </Link>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-6 sm:mt-9">
        <h2 className="mb-3 text-[16px] font-semibold text-navy sm:mb-4 sm:text-xl">
          Câu hỏi thường gặp
        </h2>
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-white">
          {faqs.map(({ q, a }) => (
            <details key={q} className="group px-3.5 py-2.5 sm:px-5 sm:py-3">
              <summary className="flex min-h-10 list-none items-center justify-between gap-3 text-[13px] font-medium text-navy sm:min-h-11 sm:gap-4 sm:text-sm">
                {q}
                <Plus
                  size={16}
                  className="shrink-0 transition-transform group-open:rotate-45 sm:size-[17px]"
                />
              </summary>
              <p className="pt-1.5 pb-2.5 text-[12.5px] text-muted sm:pt-2 sm:pb-3 sm:text-sm">
                {a}
              </p>
            </details>
          ))}
        </div>
      </section>
      <div className="mt-6 flex flex-col justify-between gap-3.5 rounded-xl bg-navy p-4 text-white sm:mt-9 sm:flex-row sm:items-center sm:gap-4 sm:p-6">
        <div>
          <h2 className="text-[16.5px] font-semibold sm:text-xl">Sẵn sàng đăng tin trên DWELL?</h2>
          <p className="mt-1 text-[12.5px] text-white/75 sm:mt-2 sm:text-sm">
            Bắt đầu với {STEPS.length} bước rõ ràng, xem lại trước khi gửi.
          </p>
        </div>
        <PostListingLink className="button-primary w-full shrink-0 sm:w-auto">
          <Plus size={16} />
          Bắt đầu đăng tin
        </PostListingLink>
      </div>
    </>
  );
}
