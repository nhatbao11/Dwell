import { absoluteUrl } from '@/config/seo';

export interface GuideTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface GuideSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: { title: string; detail: string }[];
  callout?: { title: string; body: string };
  image?: {
    src: string;
    alt: string;
    caption: string;
  };
  table?: GuideTable;
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface RentalGuideArticle {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  excerpt: string;
  category: string;
  readingMinutes: number;
  publishedAt: string;
  updatedAt: string;
  keywords: string[];
  heroImage: {
    src: string;
    alt: string;
    caption: string;
  };
  keyTakeaways: string[];
  sections: GuideSection[];
  faqs: GuideFaq[];
  ctaSearchHref: string;
  ctaSearchLabel: string;
}

export const RENTAL_GUIDES: RentalGuideArticle[] = [
  {
    slug: 'kinh-nghiem-thue-phong-tro-sinh-vien-nguoi-di-lam',
    title:
      'Kinh nghiệm thuê phòng trọ, studio cho sinh viên và người mới đi làm: 7 điều cần kiểm tra trước khi chuyển vào',
    seoTitle: 'Kinh nghiệm thuê phòng trọ, studio cho sinh viên và người đi làm',
    description:
      'Hướng dẫn chi tiết 7 bước kiểm tra thực tế khi đi xem phòng trọ, studio cho thuê: cách tính tổng chi phí, kiểm tra điện nước, an ninh, hợp đồng và tránh rủi ro mất cọc.',
    excerpt:
      'Đừng chỉ nhìn giá thuê cơ bản trên tin đăng. Nắm rõ 7 hạng mục kiểm tra thực tế từ đồng hồ điện nước, độ thông thoáng đến điều kiện hoàn cọc trước khi quyết định thuê phòng.',
    category: 'Kinh nghiệm xem phòng',
    readingMinutes: 7,
    publishedAt: '2026-10-15T08:00:00.000Z',
    updatedAt: '2026-11-12T09:30:00.000Z',
    keywords: [
      'kinh nghiệm thuê phòng trọ',
      'tìm phòng trọ sinh viên',
      'lưu ý khi thuê phòng trọ',
      'thuê căn hộ studio',
      'kiểm tra phòng trọ trước khi thuê',
    ],
    heroImage: {
      src: '/images/student-room.jpg',
      alt: 'Phòng trọ sinh viên và người đi làm sáng thoáng, bố trí giường và bàn học gọn gàng',
      caption:
        'Ưu tiên những căn phòng có cửa sổ hoặc ban công đón sáng tự nhiên để tiết kiệm điện chiếu sáng và làm mát.',
    },
    keyTakeaways: [
      'Luôn tính tổng chi phí thực trả hàng tháng (tiền thuê + điện + nước + gửi xe + rác/wifi) thay vì chỉ nhìn giá phòng cơ bản.',
      'Đi xem phòng trực tiếp để kiểm tra áp lực nước, ổ cắm điện, sóng điện thoại và tình trạng thấm tường.',
      'Quan sát con hẻm, khu để xe, hệ thống PCCC và hỏi rõ giờ giấc ra vào trước khi đặt cọc.',
      'Chỉ đặt cọc khi đã xác nhận đúng người có quyền cho thuê và ghi rõ điều kiện hoàn cọc bằng văn bản.',
    ],
    sections: [
      {
        id: 'xac-dinh-ngan-sach-thuc-te',
        heading: '1. Xác định ngân sách thực tế: Tiền thuê phòng chỉ là phần nổi',
        paragraphs: [
          'Sai lầm phổ biến nhất của tân sinh viên và người mới đi làm khi tìm phòng trọ là dành toàn bộ ngân sách dự kiến cho tiền phòng cơ bản. Trên thực tế, các khoản phí định kỳ hàng tháng như tiền điện, tiền nước, phí gửi xe, internet, thu gom rác và vệ sinh hành lang thường cộng thêm từ 500.000đ đến 1.200.000đ mỗi tháng.',
          'Nguyên tắc an toàn là tổng chi phí nhà ở (đã bao gồm toàn bộ phụ phí) chỉ nên chiếm tối đa 25%–30% thu nhập hàng tháng hoặc ngân sách sinh hoạt của bạn. Ngoài ra, hãy chuẩn bị sẵn khoản tiền đầu kỳ gồm 1 tháng tiền nhà đầu tiên cộng 1–2 tháng tiền đặt cọc.',
        ],
        callout: {
          title: 'Mẹo đọc bảng chi phí trên Dwell',
          body: 'Trên mỗi tin đăng của Dwell, tiền thuê cơ bản, tiền cọc và các khoản phí định kỳ được tách thành từng dòng riêng biệt. Những khoản chủ nhà chưa nhập sẽ hiển thị rõ là "chưa cung cấp" để bạn chủ động hỏi ngay từ cuộc gọi đầu tiên.',
        },
      },
      {
        id: '7-diem-can-kiem-tra-khi-xem-phong',
        heading: '2. Bảy hạng mục bắt buộc phải kiểm tra khi đi xem phòng trực tiếp',
        paragraphs: [
          'Hình ảnh giúp bạn lọc nhanh những căn phòng phù hợp gu thẩm mỹ, nhưng trải nghiệm sống hàng ngày phụ thuộc vào kết cấu kỹ thuật và môi trường xung quanh. Khi đến xem phòng, hãy dành 15 phút kiểm tra lần lượt 7 yếu tố sau:',
        ],
        bullets: [
          {
            title: 'Độ thông thoáng và hướng nắng',
            detail:
              'Phòng tầng áp mái hoặc hướng Tây không có rèm cản nhiệt sẽ rất nóng vào buổi chiều, làm hóa đơn tiền điện máy lạnh tăng gấp đôi. Hãy ưu tiên phòng có cửa sổ mở ra giếng trời hoặc mặt thoáng.',
          },
          {
            title: 'Đồng hồ điện nước và áp lực nước',
            detail:
              'Mở thử vòi sen, vòi rửa chén và xả bồn cầu để kiểm tra nước có mạnh không, thoát nước sàn có nhanh không. Hỏi rõ vị trí đồng hồ điện riêng của từng phòng.',
          },
          {
            title: 'Tường, trần nhà và mùi ẩm mốc',
            detail:
              'Quan sát kỹ góc tường, chân tường sát nhà vệ sinh và khu vực bệ cửa sổ. Các vết ố vàng hoặc sơn bong tróc là dấu hiệu thấm dột khi trời mưa lớn.',
          },
          {
            title: 'Hệ thống khóa cửa và an ninh',
            detail:
              'Cửa phòng cần có chốt khóa trong chắc chắn. Khu vực cổng chính và nhà để xe nên có khóa vân tay, thẻ từ hoặc camera giám sát 24/7.',
          },
          {
            title: 'An toàn phòng cháy chữa cháy (PCCC)',
            detail:
              'Kiểm tra lối thoát hiểm cầu thang bộ có thông thoáng không, mỗi tầng có trang bị bình chữa cháy, đèn sự cố và chuông báo khói hoạt động bình thường hay không.',
          },
          {
            title: 'Sóng di động và chất lượng Wifi',
            detail:
              'Nhiều phòng ở tầng trệt sâu trong hẻm hoặc giữa tòa nhà bị yếu sóng 4G/5G. Hãy mở điện thoại kiểm tra vạch sóng ngay trong phòng.',
          },
          {
            title: 'Môi trường hẻm và tiện ích bán kính 500m',
            detail:
              'Hỏi thăm hàng xóm hoặc quan sát cốt nền đường xem hẻm có bị ngập khi mưa lớn hay triều cường không, buổi tối có đèn đường sáng không.',
          },
        ],
        image: {
          src: '/images/rooms/ben-thanh-alley.jpg',
          alt: 'Kiểm tra hẻm ra vào, khu vực để xe và an ninh xung quanh nhà trọ trước khi thuê',
          caption:
            'Đừng quên quan sát con hẻm trước nhà, hệ thống chiếu sáng và độ cao nền đường để tránh khu vực ngập nước.',
        },
      },
      {
        id: 'bang-kiem-tra-nhanh-khi-di-xem-tro',
        heading: '3. Bảng checklist đối chiếu nhanh khi đi xem nhà trọ',
        paragraphs: [
          'Bạn có thể lưu lại bảng đối chiếu dưới đây trên điện thoại để đánh giá khách quan từng căn phòng khi đi khảo sát 2–3 nơi trong cùng một buổi:',
        ],
        table: {
          caption: 'Bảng tiêu chí kiểm tra thực tế khi đi xem phòng trọ, studio',
          headers: ['Hạng mục', 'Cách kiểm tra tại chỗ', 'Dấu hiệu rủi ro cần cân nhắc'],
          rows: [
            [
              'Điện & Nước',
              'Xem đồng hồ điện riêng, mở vòi sen và xả thử nước sàn',
              'Không có đồng hồ riêng hoặc nước chảy yếu ở tầng cao',
            ],
            [
              'Chống thấm & Thông gió',
              'Nhìn kỹ trần nhà, góc chân tường, đóng cửa 5 phút cảm nhận độ thoáng',
              'Mùi ẩm mốc nồng, tường bong sơn hoặc phòng kín hoàn toàn không có ô thoáng',
            ],
            [
              'Nội thất bàn giao',
              'Bật thử máy lạnh 10 phút, mở tủ lạnh, kiểm tra bản lề tủ và vòi nước nóng',
              'Máy lạnh chỉ quạt gió không lạnh, đệm hoặc tủ gỗ bị mối mọt',
            ],
            [
              'An ninh & Giờ giấc',
              'Hỏi giờ đóng mở cổng, số lượng xe được gửi, quy định khách đến chơi',
              'Khu để xe không có khóa cổng/camera hoặc thu thêm phí mở cửa khuya bất hợp lý',
            ],
            [
              'Pháp lý & Tiền cọc',
              'Đọc kỹ điều khoản hoàn cọc, thời hạn thuê tối thiểu và thời gian báo trước',
              'Biên nhận cọc viết tay sơ sài, không ghi rõ điều kiện hoàn cọc',
            ],
          ],
        },
      },
      {
        id: 'nguyen-tac-an-toan-truoc-khi-chuyen-khoan',
        heading: '4. Nguyên tắc an toàn trước khi đặt cọc giữ phòng',
        paragraphs: [
          'Dù căn phòng trên mạng có đẹp và giá tốt đến đâu, tuyệt đối không chuyển khoản tiền cọc giữ chỗ khi bạn chưa bước chân vào căn phòng đó hoặc chưa có người quen đến xác nhận thực tế. Các tin đăng yêu cầu "cọc gấp kẻo có người khác lấy mất" khi chưa xem nhà luôn tiềm ẩn rủi ro cao.',
          'Khi đã ưng ý sau buổi xem trực tiếp, hãy yêu cầu lập biên nhận đặt cọc hoặc ký hợp đồng trực tiếp tại địa chỉ nhà cho thuê, ghi rõ số tiền cọc, ngày bàn giao phòng, danh mục thiết bị chủ nhà cam kết bổ sung/sửa chữa trước khi bạn dọn vào.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Sinh viên mới nhập học hoặc người chuyển việc nên tìm phòng trước bao lâu?',
        answer:
          'Thời điểm lý tưởng nhất là từ 10 đến 20 ngày trước ngày dự kiến chuyển vào. Tìm quá sớm (trên 1 tháng) hầu hết các phòng trống hiện tại sẽ yêu cầu tính tiền thuê ngay, còn tìm quá sát ngày dễ khiến bạn phải chọn vội căn phòng chưa ưng ý.',
      },
      {
        question: 'Có nên chuyển khoản cọc giữ phòng khi mới xem qua video không?',
        answer:
          'Không nên. Video chỉ phản ánh một góc không gian, không thể giúp bạn kiểm tra mùi ẩm, tiếng ồn, áp lực nước, tình trạng ngập hẻm hay xác thực người nhận tiền có đúng là chủ nhà/người quản lý hợp pháp hay không.',
      },
      {
        question: 'Đi xem phòng trọ vào khung giờ nào là tốt nhất?',
        answer:
          'Khung giờ từ 14h00–16h30 giúp bạn kiểm tra rõ nhất độ nóng và ánh sáng tự nhiên của căn phòng. Nếu đã ưng ý, bạn nên ghé qua con hẻm thêm một lần vào khoảng 19h30–21h00 để quan sát tình hình an ninh, đèn đường và chỗ để xe lúc cư dân đã đi làm về đủ.',
      },
    ],
    ctaSearchHref: '/search',
    ctaSearchLabel: 'Tìm phòng trọ & studio',
  },
  {
    slug: 'cach-tinh-tien-dien-nuoc-va-chi-phi-thue-tro',
    title:
      'Cách tính tiền điện nước phòng trọ và các khoản phí hàng tháng: Bảng dự toán tránh đội giá',
    seoTitle: 'Cách tính tiền điện nước phòng trọ và các khoản phí hàng tháng',
    description:
      'Tìm hiểu cách tính tiền điện (kWh), tiền nước (m³ hoặc theo người), phí dịch vụ, gửi xe, internet khi thuê phòng trọ, studio và bảng dự toán chi phí thực tế hàng tháng.',
    excerpt:
      'Giá phòng 3,5 triệu nhưng cuối tháng tổng hóa đơn lên tới 4,6 triệu? Hiểu rõ cách tính từng khoản phụ phí điện, nước, dịch vụ giúp bạn so sánh chính xác hai căn phòng trước khi thuê.',
    category: 'Chi phí & Hóa đơn',
    readingMinutes: 6,
    publishedAt: '2026-10-20T08:00:00.000Z',
    updatedAt: '2026-11-13T10:00:00.000Z',
    keywords: [
      'giá điện nước phòng trọ',
      'cách tính tiền điện phòng trọ',
      'chi phí thuê phòng trọ hàng tháng',
      'phí dịch vụ chung cư mini',
      'tiền thuê trọ phát sinh',
    ],
    heroImage: {
      src: '/images/studio-loft.jpg',
      alt: 'Căn hộ studio cho thuê có bảng kê chi phí điện nước và dịch vụ rõ ràng',
      caption:
        'Một căn phòng có giá thuê cơ bản nhỉnh hơn 200.000đ nhưng điện nước giá hợp lý thường tiết kiệm hơn phòng giá rẻ mà phụ phí cao.',
    },
    keyTakeaways: [
      'Luôn phân tách chi phí thuê nhà thành 3 nhóm: Tiền thuê cố định, Phí dịch vụ định kỳ (xe, rác, wifi) và Phí theo mức sử dụng (điện, nước).',
      'Máy lạnh, bình nóng lạnh và bếp điện từ là 3 thiết bị chiếm tới 75% lượng điện tiêu thụ hàng tháng trong phòng trọ.',
      'Chốt và chụp ảnh chỉ số đồng hồ điện, nước ngay ngày nhận bàn giao phòng để làm căn cứ tính hóa đơn tháng đầu tiên.',
    ],
    sections: [
      {
        id: 'vi-sao-can-tach-bach-3-nhom-chi-phi',
        heading: '1. Vì sao cần tách bạch 3 nhóm chi phí khi so sánh phòng trọ?',
        paragraphs: [
          'Khi tìm kiếm trên thị trường, rất nhiều người thuê so sánh hai căn phòng chỉ qua con số giá thuê cơ bản (ví dụ: Phòng A giá 3,5 triệu/tháng và Phòng B giá 3,8 triệu/tháng). Tuy nhiên, nếu Phòng A thu phí dịch vụ 250.000đ/người, phí gửi xe 200.000đ/xe và đơn giá điện cao, trong khi Phòng B miễn phí gửi xe và tính điện nước sát thực tế, tổng số tiền bạn phải trả cuối tháng tại Phòng B lại thấp hơn đáng kể.',
          'Để không bị bất ngờ khi nhận hóa đơn tháng đầu tiên, bạn nên quy mọi căn phòng đang cân nhắc về cùng một công thức: Tổng chi phí dự kiến = Tiền thuê cơ bản + Tổng phí định kỳ cố định + Ước tính tiền điện nước theo thói quen sinh hoạt.',
        ],
      },
      {
        id: 'cach-tinh-tien-dien-nuoc-pho-bien',
        heading: '2. Cách tính tiền điện và tiền nước phòng trọ phổ biến hiện nay',
        paragraphs: [
          'Trong các khu nhà trọ, studio và căn hộ dịch vụ, tiền điện và tiền nước thường được áp dụng theo một trong các hình thức dưới đây. Việc nắm rõ đơn giá và đơn vị tính giúp bạn chủ động kiểm soát hóa đơn:',
        ],
        bullets: [
          {
            title: 'Tiền điện tính theo đồng hồ riêng từng phòng (đ/kWh)',
            detail:
              'Mỗi phòng có một công tơ điện riêng. Số tiền điện = (Chỉ số cuối kỳ - Chỉ số đầu kỳ) × Đơn giá mỗi kWh đã thỏa thuận trong hợp đồng. Hãy kiểm tra công tơ đang ở chỉ số bao nhiêu ngay ngày dọn vào.',
          },
          {
            title: 'Tiền nước tính theo khối (đ/m³) hoặc khoán theo người (đ/người/tháng)',
            detail:
              'Với phòng có đồng hồ nước riêng, bạn trả theo số khối thực dùng (trung bình 1 người dùng khoảng 3–5 m³/tháng). Với nhà trọ khoán theo đầu người, mức thu phổ biến dao động từ 80.000đ–120.000đ/người/tháng.',
          },
          {
            title: 'Các thiết bị tiêu tốn nhiều điện nhất trong phòng',
            detail:
              'Nếu phòng dùng máy lạnh đời cũ (không có Inverter) hoặc để bình nước nóng bật 24/24, sản lượng điện có thể tăng từ 120 kWh lên hơn 250 kWh/tháng. Hãy tắt aptomat bình nóng lạnh sau khi sử dụng và vệ sinh lưới lọc máy lạnh định kỳ 3–6 tháng/lần.',
          },
        ],
        image: {
          src: '/images/rooms/studio-kitchen.jpg',
          alt: 'Khu vực bếp nấu ăn, tủ lạnh và các thiết bị điện trong phòng studio cho thuê',
          caption:
            'Kiểm tra tem tiết kiệm năng lượng của tủ lạnh, máy lạnh và tình trạng hoạt động của bếp điện trước khi ký hợp đồng.',
        },
      },
      {
        id: 'bang-du-toan-chi-phi-hang-thang',
        heading: '3. Bảng dự toán các khoản phí thuê trọ hàng tháng (Tham khảo)',
        paragraphs: [
          'Bảng dưới đây tổng hợp các khoản phí thường gặp nhất tại các phòng trọ, studio ở TP.HCM, Hà Nội, Bình Dương và các khu vực lân cận để bạn đối chiếu khi hỏi chủ nhà:',
        ],
        table: {
          caption: 'Bảng các khoản chi phí cần hỏi rõ trước khi thuê phòng trọ, studio',
          headers: [
            'Khoản phí',
            'Đơn vị tính phổ biến',
            'Mức tham khảo trên thị trường',
            'Câu hỏi cần làm rõ với chủ nhà',
          ],
          rows: [
            [
              'Tiền điện',
              'Theo đồng hồ riêng (đ/kWh)',
              'Theo giá nhà nước hoặc đơn giá thỏa thuận rõ trong hợp đồng',
              'Đồng hồ đặt ở đâu? Có tính thêm điện chiếu sáng/máy bơm hành lang không?',
            ],
            [
              'Tiền nước',
              'Theo khối (đ/m³) hoặc theo người',
              '15.000–25.000đ/m³ hoặc 80.000–120.000đ/người/tháng',
              'Nước máy thành phố hay nước giếng lọc? Nếu đi vắng cả tháng tính thế nào?',
            ],
            [
              'Phí gửi xe máy',
              'Theo chiếc (đ/xe/tháng)',
              'Miễn phí hoặc 100.000–200.000đ/xe/tháng',
              'Mỗi phòng được gửi tối đa mấy xe? Khách đến chơi gửi xe có mất phí không?',
            ],
            [
              'Internet / Wifi',
              'Theo phòng hoặc theo người',
              '80.000–150.000đ/phòng/tháng (hoặc tự lắp đường truyền riêng)',
              'Mỗi tầng có bộ phát riêng không hay dùng chung cả tòa nhà?',
            ],
            [
              'Phí dịch vụ chung',
              'Theo phòng hoặc theo người',
              '50.000–200.000đ/tháng (rác, vệ sinh, thang máy, máy giặt chung)',
              'Phí dịch vụ đã bao gồm tiền giặt sấy và vệ sinh hành lang chưa?',
            ],
          ],
        },
      },
      {
        id: 'meo-kiem-soat-hoa-don-hang-thang',
        heading: '4. Ba thói quen giúp tiết kiệm 300.000đ–600.000đ tiền điện nước mỗi tháng',
        paragraphs: [
          'Thứ nhất, ngay khi nhận phòng, hãy chụp ảnh mặt đồng hồ điện và đồng hồ nước gửi vào nhóm tin nhắn chung với chủ nhà để cả hai bên lưu lại mốc chỉ số bàn giao.',
          'Thứ hai, kết hợp máy lạnh ở mức 26–27 độ C cùng một chiếc quạt máy nhỏ để hơi lạnh lan tỏa đều khắp phòng chỉ trong 5 phút, vừa mát dễ chịu vừa giảm tải cho cục nóng.',
          'Thứ ba, kiểm tra kỹ phao bồn cầu và các khớp nối vòi xịt, vòi sen. Một bồn cầu bị rò nước ngầm có thể làm thất thoát từ 5 đến 10 m³ nước mỗi tháng mà bạn không hề nhận ra.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Làm sao biết một phòng trọ trên Dwell gồm những khoản phí nào?',
        answer:
          'Trên Dwell, mỗi trang chi tiết phòng đều có bảng "Chi phí hàng tháng" tách riêng tiền thuê cơ bản, các khoản phí cố định đã biết và các khoản tính theo mức sử dụng thực tế. Khoản nào chủ nhà chưa kê khai sẽ được đánh dấu rõ để bạn hỏi trước khi đi xem.',
      },
      {
        question: 'Tiền nước tính theo đồng hồ (m³) hay khoán theo đầu người có lợi hơn?',
        answer:
          'Nếu bạn đi làm cả ngày ở văn phòng và ít nấu nướng, giặt giũ tại nhà (mức dùng dưới 3 m³/tháng), tính theo đồng hồ khối sẽ tiết kiệm hơn. Ngược lại, nếu ở 2 người và thường xuyên nấu ăn, giặt đồ tại phòng, mức khoán cố định 80.000đ–100.000đ/người giúp bạn dễ dự toán chi phí cố định hơn.',
      },
      {
        question: 'Chủ nhà có được tự ý tăng giá điện, nước hoặc phí dịch vụ giữa chừng không?',
        answer:
          'Mọi đơn giá điện, nước, phí dịch vụ cần được ghi cụ thể thành con số trong hợp đồng thuê nhà. Trong suốt thời hạn hợp đồng còn hiệu lực, việc thay đổi đơn giá chỉ được thực hiện khi có sự thống nhất của hai bên hoặc theo điều khoản điều chỉnh đã ký kết.',
      },
    ],
    ctaSearchHref: '/search',
    ctaSearchLabel: 'Tìm phòng minh bạch chi phí',
  },
  {
    slug: 'luu-y-hop-dong-thue-nha-va-dat-coc-phong-tro',
    title:
      'Lưu ý khi ký hợp đồng thuê phòng trọ và đặt cọc: Cách bảo vệ tiền cọc khi kết thúc hợp đồng',
    seoTitle: 'Lưu ý ký hợp đồng thuê phòng trọ và đặt cọc an toàn',
    description:
      'Kinh nghiệm đọc hợp đồng thuê phòng trọ, căn hộ studio: 6 điều khoản quan trọng về tiền cọc, thời hạn báo trước, bàn giao nội thất và quy trình nhận lại cọc đầy đủ.',
    excerpt:
      'Hầu hết tranh chấp tiền cọc xuất phát từ những điều khoản ghi mập mờ hoặc thiếu biên bản bàn giao hiện trạng lúc mới nhận phòng. Kiểm tra ngay 6 điều khoản cốt lõi trước khi đặt bút ký.',
    category: 'Hợp đồng & Tiền cọc',
    readingMinutes: 8,
    publishedAt: '2026-10-25T08:00:00.000Z',
    updatedAt: '2026-11-14T11:00:00.000Z',
    keywords: [
      'hợp đồng thuê phòng trọ',
      'đặt cọc thuê phòng trọ',
      'điều kiện hoàn cọc phòng trọ',
      'tránh mất cọc thuê nhà',
      'biên bản bàn giao phòng trọ',
    ],
    heroImage: {
      src: '/images/serviced-apartment.jpg',
      alt: 'Không gian căn hộ cho thuê đầy đủ nội thất cần lập biên bản bàn giao chi tiết khi ký hợp đồng',
      caption:
        'Càng nhiều nội thất đi kèm (máy lạnh, tủ lạnh, sofa, máy giặt), biên bản bàn giao hiện trạng khi ký hợp đồng càng phải chi tiết.',
    },
    keyTakeaways: [
      'Phân biệt rõ "tiền cọc giữ phòng" (trước khi ký hợp đồng) và "tiền đặt cọc thực hiện hợp đồng" (bảo đảm tài sản và thời hạn thuê).',
      'Hợp đồng bắt buộc phải ghi rõ số ngày báo trước khi chấm dứt hợp đồng (thường là 30 ngày) và thời hạn chủ nhà hoàn trả tiền cọc.',
      'Luôn lập danh mục nội thất kèm ảnh chụp/video hiện trạng ngay ngày nhận chìa khóa để tránh phải đền bù những hư hỏng có sẵn từ trước.',
    ],
    sections: [
      {
        id: 'phan-biet-coc-giu-cho-va-coc-hop-dong',
        heading: '1. Phân biệt cọc giữ phòng và tiền đặt cọc hợp đồng',
        paragraphs: [
          'Trong giao dịch thuê trọ, có hai giai đoạn đặt cọc thường bị nhầm lẫn. Giai đoạn đầu là "cọc giữ chỗ" khi bạn đã xem phòng ưng ý nhưng vài ngày sau mới dọn vào và ký hợp đồng chính thức. Khi giao khoản tiền này, biên nhận cần ghi rõ: ngày ký hợp đồng chính thức, ngày nhận phòng, giá thuê, các khoản phí đi kèm và cam kết hoàn lại 100% nếu chủ nhà không bàn giao đúng căn phòng hoặc đúng tình trạng đã thỏa thuận.',
          'Giai đoạn thứ hai là "tiền đặt cọc thực hiện hợp đồng" (thường tương đương 1 đến 2 tháng tiền phòng). Khoản tiền này được chủ nhà giữ trong suốt thời gian bạn thuê để đảm bảo bạn ở đủ thời hạn cam kết, thanh toán hết hóa đơn điện nước cuối kỳ và bàn giao lại phòng đúng hiện trạng.',
        ],
      },
      {
        id: '6-dieu-khoan-bat-buoc-trong-hop-dong',
        heading: '2. Sáu điều khoản bắt buộc phải kiểm tra trước khi đặt bút ký',
        paragraphs: [
          'Dù hợp đồng thuê phòng chỉ dài 2 trang giấy, hãy đọc kỹ từng mục và yêu cầu bổ sung nếu thiếu một trong 6 nội dung cốt lõi sau:',
        ],
        bullets: [
          {
            title: 'Thông tin định danh và tư cách pháp lý của bên cho thuê',
            detail:
              'Ghi đầy đủ họ tên, số CCCD, số điện thoại của chủ nhà hoặc người được ủy quyền quản lý hợp pháp, kèm địa chỉ chính xác của căn nhà và mã số phòng.',
          },
          {
            title: 'Giá thuê cố định và chu kỳ thanh toán',
            detail:
              'Ghi rõ số tiền thuê mỗi tháng, ngày thanh toán hàng tháng (ví dụ: từ ngày 01 đến ngày 05) và cam kết giữ nguyên giá thuê trong suốt thời hạn hợp đồng.',
          },
          {
            title: 'Thời hạn thuê và điều kiện gia hạn',
            detail:
              'Xác định rõ hợp đồng kéo dài 6 tháng hay 12 tháng, tính từ ngày nào đến ngày nào, và nếu muốn gia hạn thì hai bên trao đổi trước bao nhiêu ngày.',
          },
          {
            title: 'Điều kiện hoàn trả tiền đặt cọc',
            detail:
              'Ghi cụ thể: Khi hết hạn hợp đồng và người thuê báo trước đúng hạn (ví dụ 30 ngày), thanh toán đủ điện nước và bàn giao tài sản nguyên vẹn (trừ hao mòn tự nhiên), bên cho thuê hoàn trả 100% tiền cọc trong vòng bao nhiêu ngày.',
          },
          {
            title: 'Trách nhiệm sửa chữa thiết bị hư hỏng',
            detail:
              'Làm rõ nguyên tắc: các hư hỏng thuộc về kết cấu tòa nhà, đường ống ngầm hoặc hao mòn tự nhiên của thiết bị cũ (máy lạnh, tủ lạnh) do chủ nhà chi trả; hư hỏng do lỗi sử dụng của người thuê thì người thuê khắc phục.',
          },
          {
            title: 'Quy định về cho thuê lại hoặc nhượng hợp đồng (sang phòng)',
            detail:
              'Nếu bạn có khả năng chuyển công tác hoặc đổi trường học, hãy hỏi trước xem trường hợp bạn tìm được người thuê mới thế chỗ thì có được nhận lại tiền cọc hay không.',
          },
        ],
        image: {
          src: '/images/rooms/studio-dining.jpg',
          alt: 'Kiểm tra bàn ghế, nội thất và thiết bị trong phòng trước khi ký biên bản bàn giao',
          caption:
            'Ghi chú rõ các vết trầy xước hoặc tình trạng hoạt động của từng món nội thất ngay trong phụ lục bàn giao phòng.',
        },
      },
      {
        id: 'bang-doi-chieu-dieu-khoan-hop-dong',
        heading: '3. Bảng đối chiếu cách ghi điều khoản hợp đồng an toàn',
        paragraphs: [
          'Một câu chữ rõ ràng trong hợp đồng sẽ giúp cả người thuê và chủ nhà tránh được 90% hiểu lầm không đáng có khi kết thúc hợp đồng:',
        ],
        table: {
          caption: 'Cách ghi điều khoản hợp đồng thuê nhà rõ ràng, bảo vệ quyền lợi hai bên',
          headers: [
            'Nội dung thỏa thuận',
            'Cách ghi chung chung (Dễ tranh chấp)',
            'Cách ghi minh bạch (Nên áp dụng)',
          ],
          rows: [
            [
              'Đơn giá điện, nước, dịch vụ',
              'Tính theo quy định của nhà trọ từng thời điểm',
              'Ghi rõ con số: Điện ... đ/kWh, Nước ... đ/m³, Xe ... đ/chiếc, Rác/Wifi ... đ/tháng',
            ],
            [
              'Hoàn trả tiền cọc khi hết hạn',
              'Hoàn lại cọc sau khi trả phòng',
              'Hoàn trả 100% tiền cọc (sau khi trừ hóa đơn điện nước kỳ cuối) ngay trong ngày bàn giao hoặc tối đa 03 ngày làm việc',
            ],
            [
              'Tình trạng nội thất bàn giao',
              'Bàn giao phòng và trang thiết bị hoạt động tốt',
              'Liệt kê số lượng + tình trạng từng món (VD: 01 máy lạnh Panasonic hoạt động bình thường, mặt bàn có 1 vết xước nhẹ)',
            ],
            [
              'Bảo hành thiết bị đầu kỳ',
              'Người thuê tự bảo quản thiết bị từ ngày nhận',
              'Chủ nhà bảo hành mọi lỗi kỹ thuật sẵn có của máy lạnh, bình nóng lạnh, tủ lạnh trong 7–14 ngày đầu tiên sau khi nhận phòng',
            ],
          ],
        },
      },
      {
        id: 'quy-trinh-tra-phong-nhan-lai-coc',
        heading: '4. Bốn bước trả phòng gọn gàng để nhận lại 100% tiền cọc',
        paragraphs: [
          'Để quá trình kết thúc hợp đồng diễn ra thuận lợi, hãy nhắn tin thông báo cho chủ nhà đúng mốc thời gian quy định trong hợp đồng (thông thường là trước 30 ngày) và chụp lại màn hình tin nhắn xác nhận.',
          'Trước ngày chuyển đi 1–2 hôm, hãy vệ sinh sạch sẽ căn phòng, thu dọn rác, kiểm tra lại các bóng đèn, vòi nước và cùng chủ nhà đối chiếu biên bản bàn giao ban đầu, chốt chỉ số đồng hồ điện nước cuối cùng để khấu trừ và nhận lại tiền cọc ngay tại chỗ.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Tiền đặt cọc thuê phòng trọ, studio thường là bao nhiêu?',
        answer:
          'Đối với phòng trọ truyền thống, mức cọc phổ biến là từ nửa tháng đến 1 tháng tiền phòng. Đối với phòng studio hoặc căn hộ dịch vụ trang bị đầy đủ nội thất (máy lạnh, tủ lạnh, máy giặt, giường tủ), mức cọc thường từ 1 đến 2 tháng tiền thuê.',
      },
      {
        question:
          'Nếu mới dọn vào vài ngày mà phát hiện máy lạnh hoặc bình nóng lạnh hỏng thì ai chịu phí sửa?',
        answer:
          'Những lỗi kỹ thuật tiềm ẩn ngay khi mới nhận bàn giao thuộc trách nhiệm khắc phục của chủ nhà. Vì vậy, bạn nên thỏa thuận rõ thời gian bảo hành thiết bị đầu kỳ (7–14 ngày đầu) và kiểm tra toàn bộ thiết bị ngay ngày đầu tiên chuyển vào.',
      },
      {
        question:
          'Hợp đồng thuê phòng trọ viết tay hoặc bản in 2 bên tự ký có giá trị pháp lý không?',
        answer:
          'Theo Bộ luật Dân sự hiện hành, hợp đồng thuê nhà ở được lập thành văn bản có đầy đủ thông tin và chữ ký xác nhận của hai bên (không bắt buộc công chứng) vẫn hoàn toàn có giá trị pháp lý để bảo vệ quyền lợi khi xảy ra tranh chấp.',
      },
    ],
    ctaSearchHref: '/search',
    ctaSearchLabel: 'Xem phòng đang cho thuê',
  },
  {
    slug: 'so-sanh-phong-tro-studio-va-can-ho-dich-vu',
    title:
      'Nên thuê phòng trọ truyền thống, phòng Studio hay Căn hộ dịch vụ? Bảng so sánh chi phí và tiện ích',
    seoTitle: 'So sánh phòng trọ, phòng Studio và Căn hộ dịch vụ chi tiết',
    description:
      'Phân biệt rõ phòng trọ truyền thống, phòng studio (chung cư mini), căn hộ dịch vụ và căn hộ chung cư: ưu nhược điểm, mức giá thuê và cách chọn loại hình phù hợp ngân sách.',
    excerpt:
      'Phòng studio khác gì phòng trọ có gác? Căn hộ dịch vụ gồm những tiện ích nào? Bảng đối chiếu chi tiết 4 loại hình lưu trú phổ biến giúp bạn chọn đúng nơi ở vừa túi tiền.',
    category: 'Phân loại chỗ ở',
    readingMinutes: 6,
    publishedAt: '2026-10-28T08:00:00.000Z',
    updatedAt: '2026-11-14T15:00:00.000Z',
    keywords: [
      'phòng studio là gì',
      'căn hộ dịch vụ là gì',
      'so sánh phòng trọ và studio',
      'nên thuê chung cư mini hay phòng trọ',
      'các loại hình phòng cho thuê',
    ],
    heroImage: {
      src: '/images/metro-studio.jpg',
      alt: 'Không gian phòng studio hiện đại tích hợp khu vực ngủ, bếp và bàn làm việc',
      caption:
        'Phòng studio được thiết kế khép kín, tích hợp giường ngủ, kệ bếp và nhà vệ sinh riêng trong diện tích từ 22–35 m².',
    },
    keyTakeaways: [
      'Phòng trọ truyền thống tối ưu chi phí nhất (từ 1,8–3,5 triệu/tháng), phù hợp sinh viên hoặc người ưu tiên tiết kiệm.',
      'Phòng Studio (chung cư mini) cân bằng giữa sự riêng tư, nội thất sẵn có và mức giá tầm trung (3,5–6,5 triệu/tháng).',
      'Căn hộ dịch vụ bao gồm thêm tiện ích dọn phòng, giặt ủi, an ninh 24/7, phù hợp người đi làm bận rộn hoặc chuyên gia.',
    ],
    sections: [
      {
        id: 'phong-tro-truyen-thong',
        heading: '1. Phòng trọ truyền thống: Tối ưu chi phí, linh hoạt đồ đạc',
        paragraphs: [
          'Phòng trọ truyền thống (dãy trọ hoặc nhà nguyên căn ngăn phòng) thường có diện tích từ 14 m² đến 25 m², có thể kèm gác lửng để tăng không gian ngủ. Hầu hết phòng trọ cơ bản được bàn giao trống hoặc chỉ có kệ bếp nhỏ và nhà vệ sinh khép kín, giúp giá thuê giữ ở mức rất dễ tiếp cận.',
          'Loại hình này đặc biệt phù hợp với sinh viên, công nhân hoặc người đã có sẵn đồ gia dụng cá nhân (tủ lạnh, nệm, quạt, bàn học) và muốn tiết kiệm tối đa chi phí cố định hàng tháng.',
        ],
      },
      {
        id: 'phong-studio-chung-cu-mini',
        heading: '2. Phòng Studio (Chung cư mini): Khép kín, sẵn nội thất cho 1–2 người',
        paragraphs: [
          'Phòng Studio là không gian căn hộ thu nhỏ diện tích từ 22 m² đến 38 m² được thiết kế "tất cả trong một" (không chia tường ngăn phòng ngủ riêng hoặc chỉ ngăn nhẹ bằng vách kính, rèm hay gác lửng Duplex). Điểm cộng lớn nhất của Studio là thường được trang bị sẵn máy lạnh, tủ lạnh, giường nệm, tủ quần áo, kệ bếp có hút mùi và thang máy, khóa vân tay.',
          'Bạn chỉ cần xách vali vào ở mà không tốn 10–15 triệu đồng mua sắm nội thất ban đầu. Đây là lựa chọn phổ biến nhất của nhân viên văn phòng, người làm việc tự do (freelancer) hoặc các cặp đôi trẻ.',
        ],
        image: {
          src: '/images/rooms/studio-loft-bedroom.jpg',
          alt: 'Phòng studio có gác lửng hoặc vách ngăn nhẹ tối ưu diện tích cho 1 đến 2 người ở',
          caption:
            'Thiết kế studio hoặc duplex giúp phân tách góc nghỉ ngơi và khu vực sinh hoạt mà vẫn giữ được độ thoáng.',
        },
      },
      {
        id: 'can-ho-dich-vu-va-can-ho-chung-cu',
        heading: '3. Căn hộ dịch vụ và Căn hộ chung cư khác nhau thế nào?',
        paragraphs: [
          'Căn hộ dịch vụ (Serviced Apartment) là phiên bản nâng cấp của Studio hoặc căn hộ 1 phòng ngủ, nơi giá thuê hoặc gói dịch vụ đi kèm các tiện ích vận hành như: dọn vệ sinh phòng định kỳ 1–2 lần/tuần, thay chăn ga, khu giặt sấy miễn phí, lễ tân/bảo vệ trực và hỗ trợ kỹ thuật nhanh chóng.',
          'Trong khi đó, Căn hộ chung cư thương mại nằm trong các dự án lớn, có diện tích từ 45 m² đến 90 m² (1–3 phòng ngủ), hưởng lợi từ hệ sinh thái nội khu (công viên, siêu thị, hầm để xe ô tô, hồ bơi) và phí quản lý tính theo quy chuẩn ban quản lý tòa nhà, rất phù hợp cho gia đình nhỏ hoặc nhóm 2–4 bạn ở ghép.',
        ],
      },
      {
        id: 'bang-so-sanh-4-loai-hinh-thue',
        heading: '4. Bảng so sánh chi tiết 4 loại hình thuê nhà phổ biến',
        paragraphs: [
          'Đối chiếu nhanh các tiêu chí về diện tích, nội thất, chi phí và đối tượng phù hợp ngay trong bảng dưới đây:',
        ],
        table: {
          caption: 'Bảng so sánh Phòng trọ, Studio, Căn hộ dịch vụ và Căn hộ chung cư',
          headers: [
            'Tiêu chí',
            'Phòng trọ',
            'Studio / Chung cư mini',
            'Căn hộ dịch vụ',
            'Căn hộ chung cư',
          ],
          rows: [
            [
              'Diện tích phổ biến',
              '14 – 25 m² (thường có gác)',
              '22 – 35 m²',
              '28 – 50 m²',
              '45 – 90 m² (1–3 phòng ngủ)',
            ],
            [
              'Mức nội thất bàn giao',
              'Phòng trống hoặc cơ bản (kệ bếp, WC riêng)',
              'Cơ bản đến đầy đủ (máy lạnh, giường, tủ, kệ bếp)',
              'Đầy đủ 100% nội thất + đồ gia dụng, chỉ việc vào ở',
              'Từ nội thất cơ bản rèm/bếp đến full nội thất',
            ],
            [
              'Tiện ích tòa nhà',
              'Khu để xe, khóa cổng/vân tay',
              'Thang máy, khóa vân tay, camera, khu giặt chung',
              'Thêm dọn phòng định kỳ, bảo vệ, hỗ trợ kỹ thuật',
              'Hầm xe rộng, khuôn viên, siêu thị, ban quản lý riêng',
            ],
            [
              'Kỳ hạn thuê tối thiểu',
              '3 – 6 tháng',
              '6 – 12 tháng',
              'Linh hoạt từ 1 – 12 tháng',
              'Thường từ 12 tháng trở lên',
            ],
            [
              'Phù hợp nhất với',
              'Sinh viên, người lao động muốn tối ưu ngân sách',
              'Người đi làm độc thân, cặp đôi trẻ (1–2 người)',
              'Người bận rộn, chuyên gia, người công tác ngắn/dài hạn',
              'Gia đình nhỏ hoặc nhóm bạn 2–4 người thuê chung',
            ],
          ],
        },
      },
    ],
    faqs: [
      {
        question: 'Thuê chung một căn hộ 2 phòng ngủ hay thuê riêng 2 phòng studio tiết kiệm hơn?',
        answer:
          'Nếu bạn đi cùng nhóm 2–3 người bạn thân, việc thuê chung một căn hộ chung cư 2 phòng ngủ thường tiết kiệm hơn từ 15–20% chi phí trên mỗi đầu người nhờ dùng chung phòng khách, bếp lớn và được tính giá điện nước sinh hoạt theo biểu giá nhà nước của tòa chung cư.',
      },
      {
        question:
          'Phòng studio không có vách ngăn bếp thì khi nấu ăn có bị ám mùi vào quần áo không?',
        answer:
          'Để hạn chế ám mùi trong phòng studio, bạn nên ưu tiên chọn những căn có bàn bếp đặt gần cửa sổ hoặc ban công, có trang bị máy hút mùi trực tiếp và tủ quần áo có cánh đóng kín.',
      },
      {
        question:
          'Làm thế nào để lọc riêng từng loại hình Phòng trọ, Studio hay Căn hộ trên Dwell?',
        answer:
          'Trên trang Tìm phòng của Dwell, bạn chỉ cần chọn bộ lọc "Loại hình" (Phòng trọ, Studio / Chung cư mini, Căn hộ dịch vụ, Căn hộ) kết hợp mức giá tối đa và diện tích mong muốn để xem ngay các tin phù hợp.',
      },
    ],
    ctaSearchHref: '/search',
    ctaSearchLabel: 'Khám phá các loại phòng',
  },
  {
    slug: 'kinh-nghiem-tim-nguoi-o-ghep-va-thue-can-ho-chung',
    title:
      'Kinh nghiệm tìm người ở ghép và thuê chung căn hộ, phòng trọ: Cách chia tiền phòng, điện nước không mất lòng',
    seoTitle: 'Kinh nghiệm tìm người ở ghép và chia chi phí thuê nhà minh bạch',
    description:
      'Hướng dẫn tìm bạn ở ghép phòng trọ, thuê chung căn hộ 2 phòng ngủ an toàn: cách chia tiền phòng, tiền cọc, hóa đơn điện nước công bằng và quy tắc sinh hoạt chung.',
    excerpt:
      'Ở ghép giúp giảm 40%–50% chi phí nhà ở mỗi tháng nhưng dễ phát sinh mâu thuẫn nếu không thống nhất trước nguyên tắc tiền cọc, hóa đơn điện nước và giờ giấc sinh hoạt.',
    category: 'Ở ghép & Chia chi phí',
    readingMinutes: 7,
    publishedAt: '2026-11-02T08:00:00.000Z',
    updatedAt: '2026-11-15T07:30:00.000Z',
    keywords: [
      'kinh nghiệm ở ghép phòng trọ',
      'tìm người ở ghép an toàn',
      'cách chia tiền điện nước khi ở ghép',
      'thuê chung căn hộ 2 phòng ngủ',
      'nội quy ở ghép phòng trọ',
    ],
    heroImage: {
      src: '/images/two-bedroom.jpg',
      alt: 'Không gian căn hộ 2 phòng ngủ rộng rãi phù hợp nhóm bạn hoặc đồng nghiệp thuê chung',
      caption:
        'Thuê chung căn hộ 2 phòng ngủ hoặc studio lớn giúp bạn tận hưởng không gian sống tiện nghi với chi phí chỉ ngang một phòng trọ nhỏ.',
    },
    keyTakeaways: [
      'Thống nhất rõ từ đầu 3 vấn đề nhạy cảm nhất khi ở ghép: Tiền bạc (thuê nhà, cọc, điện nước), Lịch dọn vệ sinh và Quy định dẫn bạn bè về phòng.',
      'Mọi thành viên ở ghép đều nên có tên trong hợp đồng hoặc danh sách cư trú và cùng đóng góp phần tiền đặt cọc tương ứng.',
      'Quy định rõ trước trường hợp một người muốn chuyển đi sớm: phải báo trước tối thiểu 30 ngày hoặc tự tìm người thay thế phù hợp.',
    ],
    sections: [
      {
        id: 'khi-nao-nen-chon-o-ghep',
        heading: '1. Khi nào nên chọn ở ghép phòng trọ hoặc thuê chung căn hộ?',
        paragraphs: [
          'Tại các quận trung tâm hoặc khu vực gần trường đại học, khu công nghiệp lớn, giá thuê một phòng studio khép kín đầy đủ nội thất thường dao động từ 4.000.000đ đến 6.500.000đ/tháng. Nếu ở một mình, khoản chi này có thể chiếm gần một nửa thu nhập của sinh viên mới ra trường hoặc nhân viên văn phòng trẻ.',
          'Khi ghép nhóm 2–3 người để thuê một phòng rộng có gác hoặc một căn hộ chung cư 2 phòng ngủ, chi phí mỗi người giảm xuống chỉ còn 1.800.000đ–2.800.000đ/tháng mà vẫn có không gian bếp thoáng, phòng khách sinh hoạt chung, máy giặt và an ninh tòa nhà tốt hơn.',
        ],
        callout: {
          title: 'Kiểm tra giới hạn số người ở tối đa trên Dwell',
          body: 'Mỗi phòng trọ và căn hộ trên Dwell đều hiển thị rõ chỉ số "Số người ở tối đa" và quy định gửi xe của chủ nhà để nhóm bạn kiểm tra ngay trước khi liên hệ.',
        },
      },
      {
        id: '5-tieu-chi-chon-ban-cung-phong',
        heading: '2. Năm tiêu chí chọn bạn cùng phòng (Roommate) hợp tính, ở bền lâu',
        paragraphs: [
          'Dù ở ghép với bạn thân hay tìm người mới, sự tương đồng về lối sống quan trọng hơn rất nhiều so với sự thân thiết ban đầu. Hãy trao đổi thẳng thắn 5 câu hỏi sau trước khi quyết định dọn về ở chung:',
        ],
        bullets: [
          {
            title: 'Giờ giấc sinh hoạt và làm việc',
            detail:
              'Một người làm ca đêm hoặc thức học bài đến 2 giờ sáng sẽ rất khó hòa hợp với người cần tắt đèn ngủ lúc 22 giờ tối để dậy sớm đi làm.',
          },
          {
            title: 'Khả năng tài chính và thói quen đóng tiền đúng hạn',
            detail:
              'Ưu tiên người có công việc hoặc nguồn chu cấp ổn định, cam kết chuyển khoản tiền phòng và điện nước đúng ngày cố định hàng tháng (ví dụ từ ngày 01 đến ngày 03).',
          },
          {
            title: 'Tiêu chuẩn gọn gàng và vệ sinh chung',
            detail:
              'Thỏa thuận cụ thể việc rửa bát ngay sau khi ăn, lịch đổ rác hàng ngày và phân công cọ rửa nhà vệ sinh, lau sàn mỗi cuối tuần.',
          },
          {
            title: 'Quy định về đưa bạn bè hoặc người thân đến chơi',
            detail:
              'Làm rõ xem phòng có cho phép bạn khác giới hoặc người quen đến ăn uống, ngủ lại qua đêm hay không, và cần báo trước cho bạn cùng phòng như thế nào.',
          },
          {
            title: 'Thói quen sử dụng thiết bị điện (đặc biệt là máy lạnh)',
            detail:
              'Có người thích bật máy lạnh 20 độ C cả ngày, có người chỉ bật quạt để tiết kiệm điện. Hãy thống nhất khung giờ bật máy lạnh chung để cuối tháng không tranh cãi về hóa đơn điện.',
          },
        ],
        image: {
          src: '/images/rooms/studio-bathroom.jpg',
          alt: 'Khu vực nhà vệ sinh và không gian chung sạch sẽ trong căn hộ cho thuê',
          caption:
            'Khu vực bếp và nhà vệ sinh là hai nơi dễ phát sinh bất đồng nhất nếu không phân lịch trực nhật rõ ràng hàng tuần.',
        },
      },
      {
        id: 'bang-cach-chia-chi-phi-khi-o-ghep',
        heading: '3. Bảng phương án chia tiền thuê nhà, tiền cọc và điện nước công bằng',
        paragraphs: [
          'Tùy vào loại hình phòng trọ chung không gian hay căn hộ nhiều phòng ngủ có diện tích khác nhau, nhóm bạn có thể áp dụng bảng phân bổ chi phí minh bạch dưới đây:',
        ],
        table: {
          caption: 'Cách phân chia các khoản chi phí phổ biến khi ở ghép phòng trọ, căn hộ',
          headers: [
            'Khoản chi phí',
            'Ở ghép 1 phòng / Studio',
            'Thuê chung căn hộ 2–3 phòng ngủ',
            'Nguyên tắc xử lý phát sinh',
          ],
          rows: [
            [
              'Tiền thuê cơ bản',
              'Chia đều 50/50 theo đầu người',
              'Chia theo diện tích & tiện ích phòng (Phòng Master có WC riêng đóng cao hơn 15–25%)',
              'Cố định bằng văn bản từ ngày đầu ký hợp đồng',
            ],
            [
              'Tiền đặt cọc hợp đồng',
              'Đóng theo tỷ lệ bằng đúng tỷ lệ tiền phòng',
              'Ai ở phòng nào đóng phần cọc tương ứng với giá phòng đó',
              'Người tự ý dọn ra trước hạn phải tìm người mới thế cọc hoặc mất phần cọc của mình',
            ],
            [
              'Tiền điện & Nước',
              'Chia đều theo số người thực ở trong tháng',
              'Chia đều (hoặc lắp công tơ phụ cho máy lạnh từng phòng nếu nhu cầu chênh lệch lớn)',
              'Người về quê/công tác vắng mặt liên tục trên 15 ngày có thể thỏa thuận giảm 50% điện nước',
            ],
            [
              'Wifi, Rác, Phí quản lý',
              'Chia đều theo đầu người',
              'Chia đều theo đầu người vì là phí cố định duy trì căn hộ',
              'Vẫn giữ nguyên mức đóng kể cả khi đi vắng ngắn ngày',
            ],
            [
              'Phí gửi xe máy',
              'Ai có xe người đó tự đóng',
              'Tính riêng theo từng thẻ xe đăng ký với tòa nhà',
              'Không gộp vào quỹ chi tiêu chung của phòng',
            ],
          ],
        },
      },
      {
        id: 'quy-tac-rut-lui-khong-mat-long',
        heading: '4. Quy tắc khi một thành viên muốn chuyển đi trước thời hạn',
        paragraphs: [
          'Tình huống một người đột ngột chuyển đi làm những người ở lại phải gánh toàn bộ tiền phòng là nguyên nhân hàng đầu gây rạn nứt tình bạn khi ở ghép. Vì vậy, ngay từ ngày đầu góp cọc, cả nhóm cần thống nhất "Quy tắc 30 ngày".',
          'Cụ thể: Bất kỳ thành viên nào muốn chuyển ra trước khi hết hạn hợp đồng phải thông báo cho cả phòng trước ít nhất 30 ngày và có trách nhiệm đăng bài tìm người mới phù hợp (được các thành viên còn lại đồng ý) vào thế chỗ. Khi người mới chuyển khoản phần tiền cọc thay thế, thành viên cũ sẽ nhận lại đầy đủ khoản cọc ban đầu của mình.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Khi ở ghép 2–3 người thì ai nên đứng tên trên hợp đồng thuê nhà?',
        answer:
          'Tốt nhất là đề nghị chủ nhà ghi tên tất cả các thành viên cùng thuê vào hợp đồng (một người đại diện liên hệ chính, những người còn lại ghi trong danh sách người cùng cư trú) để mọi người cùng có quyền lợi pháp lý và thuận tiện đăng ký tạm trú.',
      },
      {
        question:
          'Có nên lập quỹ chung để mua đồ gia dụng lớn như tủ lạnh, máy giặt khi ở ghép không?',
        answer:
          'Thay vì góp tiền chung mua một món đồ lớn (rất khó chia khi tách phòng), mỗi người nên tự đứng tên mua một món riêng (ví dụ người A mua tủ lạnh, người B mua máy giặt hoặc lò vi sóng) để khi chuyển đi ai lấy đồ của người nấy, hoặc ưu tiên thuê phòng trên Dwell đã có sẵn nội thất cơ bản.',
      },
      {
        question: 'Làm sao quản lý chi tiêu chung trong phòng trọ không bị nhầm lẫn?',
        answer:
          'Bạn nên tạo một bảng tính Google Sheets chung hoặc nhóm chat ghim hóa đơn hàng tháng: chụp ảnh hóa đơn tiền nhà, điện, nước từ chủ nhà gửi lên trước ngày 05 hàng tháng để mọi người đối chiếu và chuyển khoản minh bạch.',
      },
    ],
    ctaSearchHref: '/search',
    ctaSearchLabel: 'Tìm phòng ở ghép rộng rãi',
  },
  {
    slug: 'checklist-chuyen-nha-tro-va-thu-tuc-tam-tru',
    title: 'Checklist chuyển phòng trọ mới từ A–Z và hướng dẫn đăng ký tạm trú cho người thuê nhà',
    seoTitle: 'Checklist chuyển nhà trọ từ A–Z và thủ tục đăng ký tạm trú',
    description:
      'Danh sách việc cần làm khi chuyển phòng trọ mới: cách đóng gói đồ đạc gọn nhẹ, nghiệm thu bàn giao phòng ngày đầu tiên và hướng dẫn thủ tục đăng ký tạm trú đúng quy định.',
    excerpt:
      'Chuyển trọ sẽ không còn cảnh thất lạc đồ đạc hay quên chốt số điện nước nếu bạn làm theo đúng lộ trình 3 giai đoạn: trước 7 ngày, ngày chuyển dọn và thủ tục tạm trú sau khi dọn vào.',
    category: 'Chuyển nhà & Thủ tục',
    readingMinutes: 6,
    publishedAt: '2026-11-08T08:00:00.000Z',
    updatedAt: '2026-11-15T08:00:00.000Z',
    keywords: [
      'checklist chuyển phòng trọ',
      'kinh nghiệm chuyển nhà trọ',
      'đăng ký tạm trú khi thuê trọ',
      'thủ tục nhận bàn giao phòng trọ',
      'chuẩn bị gì khi chuyển phòng trọ',
    ],
    heroImage: {
      src: '/images/boarding-balcony.jpg',
      alt: 'Phòng trọ mới có ban công thoáng mát sẵn sàng để người thuê chuyển đồ vào ở',
      caption:
        'Chuẩn bị checklist chuyển phòng trước 1 tuần giúp bạn tiết kiệm chi phí vận chuyển và nhận bàn giao phòng mới suôn sẻ.',
    },
    keyTakeaways: [
      'Thanh lý hoặc cho tặng đồ không còn dùng trước khi đóng gói để giảm từ 20%–30% khối lượng xe vận chuyển.',
      'Chụp ảnh mặt đồng hồ điện, đồng hồ nước và quay video toàn bộ hiện trạng phòng mới trước khi xếp đồ đạc vào.',
      'Hoàn tất khai báo đăng ký tạm trú cùng chủ nhà để đảm bảo quyền lợi hành chính, học tập và làm việc tại địa phương.',
    ],
    sections: [
      {
        id: 'chuan-bi-truoc-ngay-chuyen-phong',
        heading: '1. Trước ngày chuyển trọ 7 ngày: Phân loại đồ đạc và chốt lịch vận chuyển',
        paragraphs: [
          'Đừng đợi đến đêm cuối cùng mới bắt đầu gom đồ vào túi nilon. Trước ngày chuyển đi khoảng 1 tuần, hãy chia đồ đạc trong phòng thành 3 nhóm: Nhóm đồ thiết yếu dùng hàng ngày, Nhóm đồ dễ vỡ/điện tử và Nhóm đồ đã quá 6 tháng không đụng tới (cần thanh lý hoặc bỏ bớt).',
          'Song song đó, hãy hỏi trước chủ nhà cũ và chủ nhà mới về khung giờ được phép chuyển đồ, kích thước thang máy hoặc độ rộng của con hẻm để đặt loại xe tải nhỏ (500kg–1 tấn) hay xe ba gác cho phù hợp, tránh giờ cấm tải tại các thành phố lớn.',
        ],
      },
      {
        id: 'nghiem-thu-phong-moi-ngay-dau-tien',
        heading: '2. Năm việc cần làm ngay trong giờ đầu tiên nhận chìa khóa phòng mới',
        paragraphs: [
          'Khi đến phòng mới, khoan hãy bê thùng đồ vào ngay. Lúc căn phòng còn trống hoàn toàn là thời điểm tốt nhất để bạn thực hiện 5 thao tác nghiệm thu:',
        ],
        bullets: [
          {
            title: 'Chụp ảnh chỉ số công tơ điện và đồng hồ nước',
            detail:
              'Chụp rõ dãy số trên đồng hồ điện, nước kèm thời gian chụp và gửi ngay qua tin nhắn cho chủ nhà để xác nhận mốc tính tiền từ ngày bạn nhận phòng.',
          },
          {
            title: 'Quay video 360 độ hiện trạng tường, sàn và nội thất',
            detail:
              'Ghi lại tình trạng mặt bàn, nệm, cánh tủ, vòi sen và các vết xước sẵn có trên tường. Video này là bằng chứng đối chiếu minh bạch nhất khi bạn trả phòng sau này.',
          },
          {
            title: 'Lau dọn khử khuẩn và xả thông đường nước',
            detail:
              'Phòng trống lâu ngày thường có bụi mịn và khô phễu thoát sàn. Hãy lau sạch kệ bếp, tủ quần áo và xả nước vào các phễu thoát sàn nhà vệ sinh để ngăn mùi hôi cống.',
          },
          {
            title: 'Kiểm tra ổ khóa chính và chốt an toàn bên trong',
            detail:
              'Nếu cửa phòng dùng khóa cơ truyền thống (ổ khóa rời), bạn nên xin phép chủ nhà thay ổ khóa riêng của mình và giữ lại ổ khóa cũ của chủ nhà để lắp trả khi hết hợp đồng.',
          },
          {
            title: 'Lưu số điện thoại khẩn cấp của quản lý tòa nhà',
            detail:
              'Lưu sẵn số chủ nhà, quản lý trực kỹ thuật, mật khẩu Wifi và vị trí cầu dao điện tổng (aptomat) của tầng.',
          },
        ],
        image: {
          src: '/images/rooms/ben-thanh-alley.jpg',
          alt: 'Kiểm tra lối đi và hẻm vận chuyển đồ đạc khi dọn đến nhà trọ mới',
          caption:
            'Xác nhận trước độ rộng hẻm và khoảng cách từ điểm đỗ xe tải vào đến cầu thang tòa nhà để chủ động phương án bốc xếp.',
        },
      },
      {
        id: 'bang-checklist-chuyen-nha-3-giai-doan',
        heading: '3. Bảng tiến độ chuyển phòng trọ 3 giai đoạn không sót việc',
        paragraphs: [
          'Theo dõi từng đầu việc theo cột mốc thời gian dưới đây để ngày chuyển nhà diễn ra nhẹ nhàng trong một buổi:',
        ],
        table: {
          caption: 'Checklist chuyển phòng trọ theo 3 giai đoạn từ A–Z',
          headers: ['Giai đoạn', 'Đầu việc tại phòng cũ', 'Đầu việc tại phòng mới'],
          rows: [
            [
              'Trước 5 – 7 ngày',
              'Báo xác nhận ngày trả phòng chính thức; thanh lý đồ cồng kềnh không dùng tới',
              'Ký hợp đồng, xác nhận ngày giờ nhận chìa khóa và quy định chuyển đồ của tòa nhà',
            ],
            [
              'Trước 1 – 2 ngày',
              'Xả đá tủ lạnh trước 12 tiếng; đóng thùng quần áo, sách vở và ghi nhãn ngoài thùng',
              'Quét dọn sơ bộ phòng trống, kiểm tra lại điện nước và đèn chiếu sáng hoạt động tốt',
            ],
            [
              'Ngày chuyển phòng',
              'Vệ sinh phòng cũ, chốt công tơ điện nước, bàn giao chìa khóa & nhận lại tiền cọc',
              'Chốt chỉ số điện nước đầu kỳ, sắp xếp đồ lớn (giường, tủ lạnh) trước rồi mới mở thùng nhỏ',
            ],
            [
              'Sau 1 – 5 ngày',
              'Cập nhật lại địa chỉ nhận hàng mặc định trên các ứng dụng giao hàng, ngân hàng',
              'Phối hợp với chủ nhà hoàn tất thủ tục khai báo tạm trú theo quy định',
            ],
          ],
        },
      },
      {
        id: 'huong-dan-thu-tuc-dang-ky-tam-tru',
        heading: '4. Hướng dẫn thủ tục khai báo, đăng ký tạm trú khi đi thuê trọ',
        paragraphs: [
          'Theo quy định của Luật Cư trú, công dân đến sinh sống, học tập hoặc làm việc tại chỗ ở hợp pháp ngoài phạm vi đơn vị hành chính cấp xã nơi đã đăng ký thường trú từ 30 ngày trở lên thì thực hiện đăng ký tạm trú. Việc có xác nhận tạm trú không chỉ giúp bạn tuân thủ quy định pháp luật mà còn rất cần thiết khi làm thủ tục hành chính, đăng ký xe, khám chữa bệnh bảo hiểm hoặc vay vốn ngân hàng.',
          'Hiện nay, thủ tục khai báo lưu trú và đăng ký tạm trú đã rất thuận tiện: bạn chỉ cần chuẩn bị Căn cước công dân (CCCD) hoặc tài khoản định danh điện tử VNeID mức 2 và Hợp đồng thuê nhà có chữ ký của chủ nhà. Nhiều chủ trọ, quản lý tòa nhà sẽ hỗ trợ người thuê khai báo trực tuyến trên Cổng dịch vụ công Bộ Công an hoặc hướng dẫn bạn nộp hồ sơ trực tuyến ngay trên ứng dụng VNeID.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Người thuê nhà cần chuẩn bị giấy tờ gì để đăng ký tạm trú?',
        answer:
          'Bạn chỉ cần chuẩn bị CCCD còn hiệu lực (hoặc tài khoản VNeID mức độ 2) và Hợp đồng thuê phòng trọ/căn hộ hoặc văn bản cho thuê chỗ ở hợp pháp có xác nhận của chủ nhà.',
      },
      {
        question: 'Chuyển phòng trọ vào ngày nào trong tháng là tiết kiệm tiền nhà nhất?',
        answer:
          'Bạn nên đặt lịch chuyển vào đúng ngày bắt đầu tính tiền của hợp đồng mới và trùng với ngày kết thúc chu kỳ tháng của phòng cũ (thường là cuối tuần gần ngày 01 hoặc ngày 15 hàng tháng) để không phải trả tiền nhà song song cho cả hai nơi quá nhiều ngày.',
      },
      {
        question: 'Khi chuyển tủ lạnh sang phòng trọ mới có được cắm điện dùng ngay không?',
        answer:
          'Không nên cắm điện ngay. Trong quá trình vận chuyển, khí gas và dầu làm mát trong lốc máy bị xóc động; bạn nên đặt tủ lạnh cố định trên mặt phẳng từ 2 đến 4 tiếng rồi mới cắm điện để bảo vệ tuổi thọ máy nén.',
      },
    ],
    ctaSearchHref: '/search',
    ctaSearchLabel: 'Tìm phòng sẵn lịch vào ở',
  },
];

export function getRentalGuides(): RentalGuideArticle[] {
  return RENTAL_GUIDES;
}

export function getRentalGuideBySlug(slug: string): RentalGuideArticle | undefined {
  return RENTAL_GUIDES.find((article) => article.slug === slug);
}

export function getRelatedRentalGuides(slug: string, limit = 3): RentalGuideArticle[] {
  return RENTAL_GUIDES.filter((article) => article.slug !== slug).slice(0, limit);
}

export function guideCollectionStructuredData(articles: RentalGuideArticle[]) {
  const url = absoluteUrl('/cam-nang');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': url,
        url,
        name: 'Cẩm nang thuê phòng trọ, studio và căn hộ minh bạch | Dwell',
        description:
          'Tổng hợp kinh nghiệm tìm thuê phòng trọ, cách tính tiền điện nước, lưu ý ký hợp đồng đặt cọc và so sánh các loại hình chỗ ở thực tế.',
        inLanguage: 'vi-VN',
        isPartOf: { '@id': absoluteUrl('/#website') },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: articles.length,
          itemListElement: articles.map((article, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: article.title,
            url: absoluteUrl(`/cam-nang/${article.slug}`),
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Cẩm nang thuê', item: url },
        ],
      },
      {
        '@type': 'Organization',
        '@id': absoluteUrl('/#organization'),
        name: 'Dwell',
        url: absoluteUrl('/'),
        logo: {
          '@type': 'ImageObject',
          url: absoluteUrl('/icon-512.png'),
          width: 512,
          height: 512,
        },
      },
    ],
  };
}

export function guideArticleStructuredData(article: RentalGuideArticle) {
  const url = absoluteUrl(`/cam-nang/${article.slug}`);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        mainEntityOfPage: url,
        headline: article.title,
        description: article.description,
        inLanguage: 'vi-VN',
        datePublished: article.publishedAt,
        dateModified: article.updatedAt,
        articleSection: article.category,
        keywords: article.keywords.join(', '),
        image: [
          absoluteUrl(article.heroImage.src),
          ...article.sections
            .filter((section) => Boolean(section.image))
            .map((section) => absoluteUrl(section.image!.src)),
        ],
        author: {
          '@type': 'Organization',
          '@id': absoluteUrl('/#organization'),
          name: 'Dwell',
          url: absoluteUrl('/'),
        },
        publisher: {
          '@type': 'Organization',
          '@id': absoluteUrl('/#organization'),
          name: 'Dwell',
          logo: {
            '@type': 'ImageObject',
            url: absoluteUrl('/icon-512.png'),
            width: 512,
            height: 512,
          },
        },
        isPartOf: { '@id': absoluteUrl('/#website') },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: absoluteUrl('/') },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Cẩm nang thuê',
            item: absoluteUrl('/cam-nang'),
          },
          { '@type': 'ListItem', position: 3, name: article.seoTitle, item: url },
        ],
      },
      ...(article.faqs.length
        ? [
            {
              '@type': 'FAQPage',
              '@id': `${url}#faq`,
              mainEntity: article.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };
}
