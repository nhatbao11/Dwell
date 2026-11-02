import Image from 'next/image';
import Link from 'next/link';
import { BellRing, Bookmark, ReceiptText } from 'lucide-react';

const benefits = [
  {
    icon: Bookmark,
    title: 'Lưu tin và tìm kiếm để xem lại',
    description: 'Giữ những không gian bạn quan tâm ở cùng một nơi, thuận tiện khi so sánh.',
  },
  {
    icon: ReceiptText,
    title: 'Đọc rõ chi phí trước khi liên hệ',
    description:
      'Tiền thuê, phí định kỳ và tiền cọc được trình bày riêng. Khoản chưa có thông tin luôn được ghi rõ.',
  },
  {
    icon: BellRing,
    title: 'Theo dõi không gian bạn quan tâm',
    description:
      'Cập nhật thông tin tin đăng và giá thuê là một phần trải nghiệm tài khoản đang được xây dựng.',
  },
];
export function AuthBrandPanel() {
  return (
    <aside className="sticky top-0 hidden min-h-dvh min-w-0 flex-col justify-between bg-navy px-8 py-10 text-white lg:flex xl:px-12 xl:py-12">
      <Link href="/" aria-label="Dwell — Trang chủ" className="w-fit">
        <Image
          src="/brand/logo-reverse.png"
          alt="DWELL"
          width={110}
          height={50}
          priority
          className="h-11 w-auto"
        />
      </Link>
      <div className="mx-auto w-full max-w-[380px] py-16">
        <div className="h-[3px] w-10 rounded-full bg-gold" aria-hidden="true" />
        <p className="mt-7 text-[clamp(1.875rem,2.5vw,2.375rem)] leading-[1.3] font-semibold tracking-tight">
          An cư bắt đầu
          <br />
          từ sự an tâm.
        </p>
        <p className="mt-5 text-[15px] leading-7 text-[#c5d1e1]">
          Một nơi ở phù hợp bắt đầu từ thông tin rõ ràng về tiền thuê, các khoản phí và điều kiện
          thuê.
        </p>
        <div className="mt-10">
          {benefits.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex gap-3.5 border-t border-white/15 py-5">
              <Icon size={19} strokeWidth={1.7} className="mt-1 shrink-0 text-gold" />
              <div>
                <p className="text-sm font-medium leading-6">{title}</p>
                <p className="mt-1.5 text-sm leading-6 text-[#b7c7dc]">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="text-sm tracking-wide text-[#b7c7dc]">DWELL · Find Your Place</p>
    </aside>
  );
}
