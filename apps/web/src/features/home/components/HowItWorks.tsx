import { Search, HousePlus } from 'lucide-react';

const lanes = [
  {
    icon: Search,
    title: 'Bạn đang tìm nhà',
    steps: [
      {
        title: 'Tìm theo ngân sách',
        description:
          'Chọn khu vực, loại hình và tiền thuê mỗi tháng. Kết quả hiện ngay tiền thuê cùng phần phí định kỳ đã biết.',
      },
      {
        title: 'Đọc chi phí và điều kiện',
        description:
          'Bảng chi phí, tiền cọc, thời hạn thuê và số người ở tối đa nằm cùng một chỗ, trước khi bạn để lại số điện thoại.',
      },
      {
        title: 'Liên hệ chủ nhà',
        description:
          'Số liên hệ và địa chỉ chính xác do chủ nhà cung cấp. Bạn có thể hỏi thẳng những khoản còn ghi “chưa cung cấp”.',
      },
    ],
  },
  {
    icon: HousePlus,
    title: 'Bạn có nhà cho thuê',
    steps: [
      {
        title: 'Khai báo căn nhà',
        description:
          'Loại hình, diện tích, tiện ích và ảnh thật của chính căn nhà. Tin thiếu ảnh sẽ hiển thị thiếu, không lấy ảnh khác thay vào.',
      },
      {
        title: 'Ghi từng khoản phí',
        description:
          'Mỗi khoản phí có số tiền và cách tính riêng, kèm lựa chọn “chưa cung cấp” thay vì nhập 0.',
      },
      {
        title: 'Gửi tin để duyệt',
        description:
          'Bạn xem lại đúng những gì người thuê sẽ thấy. Gửi tin không có nghĩa là tin đã được xác minh.',
      },
    ],
  },
];
export function HowItWorks() {
  return (
    <section id="cach-hoat-dong" className="page-container section-space">
      <div className="border-t border-border pt-10 sm:pt-14 lg:pt-16">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end lg:gap-12">
          <h2 className="section-title">DWELL hoạt động thế nào</h2>
          <p className="max-w-[420px] text-label text-muted">
            Người thuê và chủ nhà đi qua cùng một bộ thông tin. Chúng tôi không đặt lịch xem nhà
            thay bạn, và không tự nhận đã kiểm tra căn nhà.
          </p>
        </div>
        <div className="mt-8 grid gap-10 lg:mt-10 lg:grid-cols-2 lg:gap-16">
          {lanes.map(({ icon: Icon, title, steps }) => (
            <div key={title}>
              <h3 className="flex items-center gap-2.5 text-label font-semibold tracking-wide text-muted uppercase">
                <Icon size={17} strokeWidth={1.6} className="text-navy" />
                {title}
              </h3>
              <ol className="mt-4 divide-y divide-border border-y border-border">
                {steps.map((step) => (
                  <li
                    key={step.title}
                    className="grid gap-2 py-4 sm:grid-cols-[132px_minmax(0,1fr)] sm:gap-4 lg:grid-cols-1 xl:grid-cols-[132px_minmax(0,1fr)]"
                  >
                    <h4 className="text-body font-medium text-ink">{step.title}</h4>
                    <p className="text-label leading-[1.8] text-muted">{step.description}</p>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
