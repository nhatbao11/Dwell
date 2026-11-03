import 'server-only';
export const USER_FEEDBACK_REFERENCE = {
  CATS: [
    {
      id: 'listing',
      name: 'Tin đăng & nhà trọ',
      icon: 'icon-house',
      hint: 'Giá thuê, hình ảnh, diện tích, tiện ích, vị trí hoặc tình trạng phòng không chính xác.',
    },
    {
      id: 'appointment',
      name: 'Lịch hẹn & thuê phòng',
      icon: 'icon-calendar-check',
      hint: 'Chủ nhà không đến hẹn, thay đổi lịch, hủy lịch hoặc khó khăn khi xem phòng.',
    },
    {
      id: 'contact',
      name: 'Liên hệ & trao đổi',
      icon: 'icon-message-square',
      hint: 'Không liên hệ được, tin nhắn gặp lỗi hoặc có hành vi trao đổi không phù hợp.',
    },
    {
      id: 'deposit',
      name: 'Giao dịch & đặt cọc',
      icon: 'icon-credit-card',
      hint: 'Vấn đề chuyển tiền, đặt cọc, xác nhận thanh toán hoặc yêu cầu hoàn tiền.',
    },
    {
      id: 'account',
      name: 'Tài khoản & kỹ thuật',
      icon: 'icon-settings',
      hint: 'Đăng nhập, hồ sơ, lỗi hiển thị hoặc lỗi tính năng.',
    },
    {
      id: 'review',
      name: 'Đánh giá & góp ý',
      icon: 'icon-message-square-text',
      hint: 'Đánh giá trải nghiệm và đề xuất cải thiện nền tảng DWELL.',
    },
    {
      id: 'safety',
      name: 'An toàn & vi phạm',
      icon: 'icon-shield-alert',
      hint: 'Dấu hiệu lừa đảo, giả mạo, quấy rối hoặc hành vi đáng ngờ.',
    },
    {
      id: 'other',
      name: 'Khác',
      icon: 'icon-ellipsis',
      hint: 'Vấn đề chưa thuộc nhóm nào ở trên.',
    },
  ],
  LISTINGS: [
    {
      type: 'LISTING',
      id: 'LST-2026-1021-0081',
      name: 'Studio có gác lửng, gần chợ Bến Thành',
      extra: 'Đã lưu · 4.500.000 đ/tháng · Quận 1',
    },
    {
      type: 'LISTING',
      id: 'LST-2026-1026-0084',
      name: 'Studio mới, cách ga Metro 400 m',
      extra: 'Đã lưu · 5.600.000 đ/tháng · Quận 1',
    },
    {
      type: 'LISTING',
      id: 'LST-2026-1018-0079',
      name: 'Căn hộ dịch vụ 1PN, có thang máy',
      extra: 'Đã lưu · 7.800.000 đ/tháng · Quận 7',
    },
    {
      type: 'LISTING',
      id: 'LST-2026-1024-0082',
      name: 'Phòng trọ ban công riêng, hẻm xe máy',
      extra: 'Đã xem 31/10 · 3.200.000 đ/tháng · Bình Thạnh',
    },
    {
      type: 'LISTING',
      id: 'LST-2026-1028-0086',
      name: 'Căn hộ 2PN ban công Đông Nam',
      extra: 'Lịch hẹn 08/11 · 12.000.000 đ/tháng · TP. Thủ Đức',
    },
    {
      type: 'LISTING',
      id: 'LST-2026-1023-0091',
      name: 'Phòng trọ Quận 1, gần chợ Bến Thành',
      extra: 'Đã xem 25/10 · 3.900.000 đ/tháng · Quận 1',
    },
  ],
  OBJECTS: [
    {
      type: 'APPOINTMENT',
      id: 'APT-2026-1108-0244',
      name: 'Xem phòng 15:00, 08/11/2026',
      extra: 'Căn hộ 2PN ban công Đông Nam · Đã xác nhận',
    },
    {
      type: 'APPOINTMENT',
      id: 'APT-2026-1030-0221',
      name: 'Xem phòng 15:00, 30/10/2026',
      extra: 'Căn hộ dịch vụ 1PN, có thang máy · Không thành',
    },
    {
      type: 'APPOINTMENT',
      id: 'APT-2026-1027-0211',
      name: 'Xem phòng 17:00, 27/10/2026',
      extra: 'Studio có gác lửng, gần chợ Bến Thành · Đã xem',
    },
    {
      type: 'CONVERSATION',
      id: 'CNV-2026-1102-0581',
      name: 'Nguyễn Văn H.',
      extra: 'Căn hộ 2PN ban công Đông Nam · 10:12 hôm nay',
    },
    {
      type: 'CONVERSATION',
      id: 'CNV-2026-1031-0566',
      name: 'Phạm Quốc Dũng',
      extra: 'Studio có gác lửng, gần chợ Bến Thành · Hôm qua',
    },
    {
      type: 'CONVERSATION',
      id: 'CNV-2026-1028-0552',
      name: 'Nguyễn Văn H.',
      extra: 'Căn hộ 2PN ban công Đông Nam · 28/10',
    },
  ],
  FEATURES: [
    {
      type: 'FEATURE',
      id: 'FEAT-SEARCH',
      name: 'Tìm kiếm phòng',
      extra: 'Bộ lọc và kết quả tìm kiếm',
    },
    {
      type: 'FEATURE',
      id: 'FEAT-SAVED',
      name: 'Lưu tin',
      extra: 'Danh sách tin đã lưu',
    },
    {
      type: 'FEATURE',
      id: 'FEAT-APPT',
      name: 'Lịch hẹn',
      extra: 'Đặt, đổi và hủy lịch xem phòng',
    },
    {
      type: 'FEATURE',
      id: 'FEAT-MSG',
      name: 'Tin nhắn',
      extra: 'Hội thoại với chủ nhà',
    },
    {
      type: 'FEATURE',
      id: 'FEAT-ACCOUNT',
      name: 'Tài khoản',
      extra: 'Đăng nhập và hồ sơ cá nhân',
    },
    {
      type: 'FEATURE',
      id: 'FEAT-OTHER',
      name: 'Tính năng khác',
      extra: 'Màn hình chưa có trong danh sách',
    },
  ],
  FEEDBACKS: [
    {
      id: 'FB-2026-1102-0151',
      category: 'listing',
      subject: 'Giá thuê thực tế khác với thông tin trên tin đăng',
      description:
        'Tin đăng ghi 4.500.000 đ/tháng. Khi gọi cho chủ nhà ngày 01/11, chủ nhà báo giá 5.200.000 đ/tháng và nói giá trên tin là giá cũ. Tôi đã lưu tin này từ 18/10.',
      expected: 'Kiểm tra lại giá trên tin đăng và yêu cầu người đăng cập nhật.',
      status: 'in_progress',
      submittedRole: 'TENANT',
      createdAt: '2026-11-02T08:20:00+07:00',
      updatedAt: '2026-11-02T14:05:00+07:00',
      refs: [
        {
          type: 'LISTING',
          id: 'LST-2026-1021-0081',
          name: 'Studio có gác lửng, gần chợ Bến Thành',
          extra: '4.500.000 đ/tháng · Quận 1',
        },
      ],
      attachments: [],
      messages: [
        {
          from: 'dwell',
          at: '2026-11-02T14:05:00+07:00',
          text: 'DWELL đã ghi nhận và đang liên hệ người đăng để đối chiếu giá. Kết quả kiểm tra sẽ được cập nhật trong mục này.',
        },
      ],
      events: [
        {
          at: '2026-11-02T08:20:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-11-02T09:40:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-11-02T14:05:00+07:00',
          label: 'DWELL trả lời',
        },
      ],
    },
    {
      id: 'FB-2026-1101-0146',
      category: 'listing',
      subject: 'Hình ảnh phòng không đúng với thực tế',
      description:
        'Ba ảnh trong tin là ảnh của căn hộ khác. Khi đến xem ngày 31/10, phòng không có ban công và nội thất khác ảnh. Tôi chụp lại ảnh thực tế trong lúc xem phòng.',
      expected: 'Yêu cầu người đăng thay ảnh đúng và cho biết DWELL xử lý trường hợp này thế nào.',
      status: 'resolved',
      submittedRole: 'TENANT',
      createdAt: '2026-11-01T09:10:00+07:00',
      updatedAt: '2026-11-02T16:40:00+07:00',
      refs: [
        {
          type: 'LISTING',
          id: 'LST-2026-1018-0079',
          name: 'Căn hộ dịch vụ 1PN, có thang máy',
          extra: '7.800.000 đ/tháng · Quận 7',
        },
      ],
      attachments: [
        {
          name: 'anh-phong-thuc-te.jpg',
          size: '1,8 MB',
          type: 'JPG',
        },
      ],
      messages: [
        {
          from: 'dwell',
          at: '2026-11-02T09:30:00+07:00',
          text: 'Đã tiếp nhận và chuyển bộ phận kiểm duyệt đối chiếu ảnh trong tin với ảnh bạn cung cấp.',
        },
        {
          from: 'dwell',
          at: '2026-11-02T16:40:00+07:00',
          text: 'Người đăng đã được yêu cầu cập nhật ảnh; tin tạm ẩn trong thời gian cập nhật. Phản hồi được ghi nhận là đã giải quyết.',
        },
      ],
      satisfaction: {
        rating: 'neutral',
        comment: 'Mong DWELL kiểm tra ảnh trước khi duyệt tin.',
        at: '2026-11-02T17:05:00+07:00',
      },
      events: [
        {
          at: '2026-11-01T09:10:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-11-01T11:00:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-11-02T09:30:00+07:00',
          label: 'DWELL trả lời',
        },
        {
          at: '2026-11-02T16:40:00+07:00',
          label: 'DWELL đánh dấu đã giải quyết',
        },
      ],
    },
    {
      id: 'FB-2026-1031-0139',
      category: 'listing',
      subject: 'Phòng đã cho thuê nhưng tin vẫn hiển thị',
      description:
        'Chủ nhà nói phòng đã cho thuê từ 25/10 nhưng tin vẫn còn trên DWELL đến 31/10. Tôi mất một buổi đi xem phòng ở Bình Thạnh.',
      expected: 'Ẩn tin đã cho thuê và nhắc người đăng cập nhật trạng thái.',
      status: 'in_progress',
      submittedRole: 'TENANT',
      createdAt: '2026-10-31T10:40:00+07:00',
      updatedAt: '2026-11-01T11:20:00+07:00',
      refs: [
        {
          type: 'LISTING',
          id: 'LST-2026-1024-0082',
          name: 'Phòng trọ ban công riêng, hẻm xe máy',
          extra: '3.200.000 đ/tháng · Bình Thạnh',
        },
      ],
      attachments: [],
      messages: [
        {
          from: 'dwell',
          at: '2026-11-01T11:20:00+07:00',
          text: 'DWELL đang xác minh trạng thái phòng với người đăng. Tin sẽ bị tạm ẩn nếu người đăng không phản hồi trong thời hạn yêu cầu.',
        },
      ],
      events: [
        {
          at: '2026-10-31T10:40:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-10-31T15:10:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-11-01T11:20:00+07:00',
          label: 'DWELL trả lời',
        },
      ],
    },
    {
      id: 'FB-2026-1030-0134',
      category: 'appointment',
      subject: 'Chủ nhà không đến lịch hẹn xem phòng',
      description:
        'Lịch hẹn 15:00 ngày 30/10 tại Phường Tân Phong, Quận 7. Tôi chờ 25 phút và gọi hai lần không được. Chủ nhà nhắn lại lúc 16:10 nói bận.',
      expected: 'Ghi nhận lịch hẹn không thành và cho biết có hỗ trợ đổi lịch không.',
      status: 'resolved',
      submittedRole: 'TENANT',
      createdAt: '2026-10-30T16:30:00+07:00',
      updatedAt: '2026-10-31T09:15:00+07:00',
      refs: [
        {
          type: 'APPOINTMENT',
          id: 'APT-2026-1030-0221',
          name: 'Xem phòng 15:00, 30/10/2026',
          extra: 'Căn hộ dịch vụ 1PN, có thang máy · Không thành',
        },
      ],
      attachments: [],
      messages: [
        {
          from: 'dwell',
          at: '2026-10-31T09:15:00+07:00',
          text: 'Lịch hẹn APT-2026-1030-0221 đã được ghi nhận là không thành. Bạn có thể đặt lịch mới với căn khác; DWELL đã gửi nhắc lịch cho người đăng ở các lịch hẹn tiếp theo.',
        },
      ],
      satisfaction: {
        rating: 'satisfied',
        comment: '',
        at: '2026-10-31T09:40:00+07:00',
      },
      events: [
        {
          at: '2026-10-30T16:30:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-10-30T18:05:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-10-31T09:15:00+07:00',
          label: 'DWELL đánh dấu đã giải quyết',
        },
      ],
    },
    {
      id: 'FB-2026-1029-0128',
      category: 'contact',
      subject: 'Không liên hệ được chủ nhà sau khi gửi tin nhắn',
      description:
        'Tôi gửi ba tin nhắn qua DWELL từ 26/10 đến 28/10, không có trả lời. Số điện thoại trên tin đăng gọi không được. Tôi vẫn muốn xem căn hộ 2PN ở TP. Thủ Đức.',
      expected: 'Cho biết có cách liên hệ khác hoặc kiểm tra tài khoản người đăng.',
      status: 'waiting_for_user',
      submittedRole: 'TENANT',
      createdAt: '2026-10-29T20:05:00+07:00',
      updatedAt: '2026-11-01T08:30:00+07:00',
      refs: [
        {
          type: 'CONVERSATION',
          id: 'CNV-2026-1028-0552',
          name: 'Nguyễn Văn H.',
          extra: 'Căn hộ 2PN ban công Đông Nam · 28/10',
        },
        {
          type: 'LISTING',
          id: 'LST-2026-1028-0086',
          name: 'Căn hộ 2PN ban công Đông Nam',
          extra: '12.000.000 đ/tháng · TP. Thủ Đức',
        },
      ],
      attachments: [],
      messages: [
        {
          from: 'dwell',
          at: '2026-11-01T08:30:00+07:00',
          text: 'Cần bạn cho biết thời điểm gửi từng tin nhắn để DWELL đối chiếu hộp thư của người đăng. Vui lòng bổ sung trong ô bên dưới.',
        },
      ],
      events: [
        {
          at: '2026-10-29T20:05:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-10-30T09:15:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-11-01T08:30:00+07:00',
          label: 'DWELL yêu cầu bổ sung thông tin',
        },
      ],
    },
    {
      id: 'FB-2026-1028-0121',
      category: 'contact',
      subject: 'Ảnh trong tin nhắn không gửi được',
      description:
        'Khi gửi ảnh mặt bằng qua hội thoại với chủ nhà, trang báo "Không thể tải tệp" nhưng không nói lý do. Tệp JPG nặng 2,1 MB, gửi trên Chrome máy tính.',
      expected: 'Cho biết giới hạn dung lượng và cách gửi ảnh.',
      status: 'new',
      submittedRole: 'TENANT',
      createdAt: '2026-10-28T21:15:00+07:00',
      updatedAt: '2026-10-28T21:15:00+07:00',
      refs: [
        {
          type: 'CONVERSATION',
          id: 'CNV-2026-1031-0566',
          name: 'Phạm Quốc Dũng',
          extra: 'Studio có gác lửng, gần chợ Bến Thành · Hôm qua',
        },
      ],
      attachments: [],
      messages: [],
      events: [
        {
          at: '2026-10-28T21:15:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
      ],
    },
    {
      id: 'FB-2026-1027-0114',
      category: 'deposit',
      subject: 'Đã chuyển tiền cọc nhưng chủ nhà chưa xác nhận',
      description:
        'Tôi chuyển 5.000.000 đ tiền cọc cho chủ nhà ngày 26/10 theo số tài khoản họ gửi trong tin nhắn DWELL. Đến 27/10 chủ nhà nói chưa nhận được và không phản hồi thêm. Giao dịch này tôi thực hiện ngoài DWELL.',
      expected: 'Cho biết DWELL kiểm tra được những gì và tôi cần chuẩn bị giấy tờ nào.',
      status: 'waiting_for_user',
      submittedRole: 'TENANT',
      createdAt: '2026-10-27T18:40:00+07:00',
      updatedAt: '2026-10-29T10:20:00+07:00',
      refs: [
        {
          type: 'LISTING',
          id: 'LST-2026-1018-0079',
          name: 'Căn hộ dịch vụ 1PN, có thang máy',
          extra: '7.800.000 đ/tháng · Quận 7',
        },
        {
          type: 'EXTERNAL_TRANSACTION_DESCRIPTION',
          id: 'Chuyển khoản 5.000.000 đ ngày 26/10',
          name: 'Ngoài hệ thống thanh toán của DWELL',
          extra: 'Chủ nhà chưa xác nhận',
        },
      ],
      attachments: [
        {
          name: 'uy-nhiem-chi-26-10.pdf',
          size: '318 KB',
          type: 'PDF',
        },
      ],
      messages: [
        {
          from: 'dwell',
          at: '2026-10-29T10:20:00+07:00',
          text: 'DWELL ghi nhận khoản chuyển ngoài nền tảng. DWELL không giữ khoản tiền này và không thể tự hoàn tiền. Cần bạn bổ sung nội dung chuyển khoản, số tài khoản nhận và thời điểm giao dịch để DWELL đối chiếu với người đăng.',
        },
      ],
      events: [
        {
          at: '2026-10-27T18:40:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-10-28T09:30:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-10-29T10:20:00+07:00',
          label: 'DWELL yêu cầu bổ sung thông tin',
        },
      ],
    },
    {
      id: 'FB-2026-1025-0108',
      category: 'safety',
      subject: 'Tin đăng có dấu hiệu giả mạo chủ nhà',
      description:
        'Một tin ở Quận 1 dùng ảnh và nội dung giống tin tôi từng xem, nhưng người đăng yêu cầu chuyển cọc trước khi xem phòng và không chịu gọi điện. Tôi chưa chuyển tiền.',
      expected: 'Kiểm tra tài khoản đăng tin và cảnh báo nếu cần.',
      status: 'in_progress',
      submittedRole: 'TENANT',
      createdAt: '2026-10-25T22:10:00+07:00',
      updatedAt: '2026-10-28T09:10:00+07:00',
      refs: [
        {
          type: 'LISTING',
          id: 'LST-2026-1023-0091',
          name: 'Phòng trọ Quận 1, gần chợ Bến Thành',
          extra: '3.900.000 đ/tháng · Quận 1',
        },
      ],
      attachments: [],
      messages: [
        {
          from: 'dwell',
          at: '2026-10-26T08:30:00+07:00',
          text: 'Đã tiếp nhận. Phản hồi về an toàn được chuyển riêng cho bộ phận kiểm duyệt và không thông báo cho tài khoản bị phản ánh.',
        },
        {
          from: 'dwell',
          at: '2026-10-28T09:10:00+07:00',
          text: 'Đang đối chiếu lịch sử đăng nhập và nội dung tin. DWELL chỉ xử lý sau khi kiểm tra, không kết luận ngay khi nhận phản hồi.',
        },
      ],
      events: [
        {
          at: '2026-10-25T22:10:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-10-26T08:00:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-10-26T08:30:00+07:00',
          label: 'DWELL trả lời',
        },
        {
          at: '2026-10-28T09:10:00+07:00',
          label: 'DWELL cập nhật tiến độ',
        },
      ],
    },
    {
      id: 'FB-2026-1022-0096',
      category: 'account',
      subject: 'Bộ lọc tìm kiếm không giữ sau khi quay lại',
      description:
        'Tôi lọc Quận 7, giá dưới 8 triệu rồi mở một tin. Khi bấm quay lại, bộ lọc về mặc định. Trình duyệt Chrome trên máy tính, xảy ra cả ngày 21/10 và 22/10.',
      expected: 'Giữ bộ lọc khi quay lại từ trang chi tiết.',
      status: 'resolved',
      submittedRole: 'TENANT',
      createdAt: '2026-10-22T14:05:00+07:00',
      updatedAt: '2026-10-24T10:30:00+07:00',
      refs: [
        {
          type: 'FEATURE',
          id: 'FEAT-SEARCH',
          name: 'Tìm kiếm phòng',
          extra: 'Bộ lọc và kết quả tìm kiếm',
        },
      ],
      attachments: [],
      messages: [
        {
          from: 'dwell',
          at: '2026-10-23T09:20:00+07:00',
          text: 'Đã tiếp nhận và chuyển bộ phận kỹ thuật kiểm tra trạng thái bộ lọc khi quay lại.',
        },
        {
          from: 'dwell',
          at: '2026-10-24T10:30:00+07:00',
          text: 'Bộ lọc đã được giữ khi quay lại từ trang chi tiết. Bạn tải lại trang một lần để nhận thay đổi.',
        },
      ],
      satisfaction: {
        rating: 'satisfied',
        comment: '',
        at: '2026-10-24T11:00:00+07:00',
      },
      events: [
        {
          at: '2026-10-22T14:05:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-10-22T16:40:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-10-23T09:20:00+07:00',
          label: 'DWELL trả lời',
        },
        {
          at: '2026-10-24T10:30:00+07:00',
          label: 'DWELL đánh dấu đã giải quyết',
        },
      ],
    },
    {
      id: 'FB-2026-1019-0088',
      category: 'review',
      subject: 'Góp ý về cách hiển thị chi phí trên thẻ tin đăng',
      description:
        'Phần "Chi phí cố định đã biết" dễ đọc. Mong DWELL ghi thêm đơn giá điện ngay trên thẻ tin đăng để so sánh nhanh hơn khi tìm phòng.',
      expected: 'Hiển thị đơn giá điện trên thẻ tin đăng.',
      status: 'resolved',
      submittedRole: 'TENANT',
      createdAt: '2026-10-19T09:20:00+07:00',
      updatedAt: '2026-10-21T15:10:00+07:00',
      refs: [],
      attachments: [],
      messages: [
        {
          from: 'dwell',
          at: '2026-10-20T10:15:00+07:00',
          text: 'Đã ghi nhận góp ý và chuyển cho nhóm sản phẩm.',
        },
        {
          from: 'dwell',
          at: '2026-10-21T15:10:00+07:00',
          text: 'Thẻ tin đăng hiện hiển thị đơn giá điện khi chủ nhà cung cấp, kèm nhãn "Theo sử dụng". Góp ý được ghi nhận là đã giải quyết.',
        },
      ],
      satisfaction: {
        rating: 'satisfied',
        comment: '',
        at: '2026-10-21T15:40:00+07:00',
      },
      events: [
        {
          at: '2026-10-19T09:20:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-10-19T14:00:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-10-20T10:15:00+07:00',
          label: 'DWELL trả lời',
        },
        {
          at: '2026-10-21T15:10:00+07:00',
          label: 'DWELL đánh dấu đã giải quyết',
        },
      ],
    },
    {
      id: 'FB-2026-1016-0079',
      category: 'appointment',
      subject: 'Hỏi cách hủy lịch xem phòng',
      description:
        'Tôi đã đặt lịch 08/11 nhưng cần hủy. Không thấy nút hủy trong trang lịch xem phòng.',
      expected: 'Cho biết cách hủy và có ảnh hưởng gì đến chủ nhà không.',
      status: 'closed',
      submittedRole: 'TENANT',
      createdAt: '2026-10-16T11:15:00+07:00',
      updatedAt: '2026-10-17T08:40:00+07:00',
      refs: [
        {
          type: 'APPOINTMENT',
          id: 'APT-2026-1108-0244',
          name: 'Xem phòng 15:00, 08/11/2026',
          extra: 'Căn hộ 2PN ban công Đông Nam · Đã xác nhận',
        },
      ],
      attachments: [],
      messages: [
        {
          from: 'dwell',
          at: '2026-10-17T08:40:00+07:00',
          text: 'Bạn hủy trong chi tiết lịch hẹn ở mục Lịch xem phòng; chủ nhà nhận thông báo ngay. Phản hồi đã đóng sau khi lịch được hủy.',
        },
      ],
      events: [
        {
          at: '2026-10-16T11:15:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-10-16T15:30:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-10-17T08:40:00+07:00',
          label: 'DWELL đóng phản hồi',
        },
      ],
    },
    {
      id: 'FB-2026-1014-0071',
      category: 'account',
      subject: 'Tin đã lưu biến mất sau khi đăng nhập lại',
      description:
        'Tôi lưu 3 tin, sau khi đăng xuất và đăng nhập lại chỉ còn 1. Xảy ra ngày 13/10 và 14/10 trên Chrome máy tính.',
      expected: 'Khôi phục danh sách đã lưu và cho biết nguyên nhân.',
      status: 'in_progress',
      submittedRole: 'TENANT',
      createdAt: '2026-10-14T08:45:00+07:00',
      updatedAt: '2026-10-30T16:20:00+07:00',
      refs: [],
      attachments: [],
      messages: [
        {
          from: 'dwell',
          at: '2026-10-16T09:30:00+07:00',
          text: 'Đã tiếp nhận và kiểm tra phiên đăng nhập của tài khoản.',
        },
        {
          from: 'dwell',
          at: '2026-10-17T14:10:00+07:00',
          text: 'Danh sách đã lưu đã được khôi phục đủ 3 tin. Nguyên nhân là phiên đăng nhập cũ chưa đồng bộ.',
        },
        {
          from: 'landlord',
          at: '2026-10-30T16:20:00+07:00',
          text: 'Hôm nay lại mất 2 tin đã lưu sau khi đăng nhập trên điện thoại. Nhờ DWELL kiểm tra lại.',
        },
      ],
      satisfaction: {
        rating: 'unsatisfied',
        comment: 'Đã báo giải quyết nhưng lỗi vẫn lặp lại.',
        at: '2026-10-18T10:00:00+07:00',
      },
      events: [
        {
          at: '2026-10-14T08:45:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-10-14T13:20:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-10-17T14:10:00+07:00',
          label: 'DWELL đánh dấu đã giải quyết',
        },
        {
          at: '2026-10-30T16:20:00+07:00',
          label: 'Bạn yêu cầu mở lại phản hồi',
        },
      ],
    },
    {
      id: 'FB-2026-1010-0063',
      category: 'listing',
      subject: 'Giá thuê hiển thị sai sau khi tôi sửa tin',
      description:
        'Tôi đã đổi giá thuê từ 3.000.000 đ sang 3.200.000 đ cho tin phòng trọ ở Quận 10, nhưng ngoài trang tìm kiếm vẫn hiện giá cũ.',
      expected: 'Kiểm tra lại giá hiển thị ngoài trang tìm kiếm.',
      status: 'resolved',
      submittedRole: 'LANDLORD',
      createdAt: '2026-10-10T10:05:00+07:00',
      updatedAt: '2026-10-12T09:30:00+07:00',
      refs: [
        {
          type: 'LISTING',
          id: 'LST-2026-1005-0071',
          name: 'Phòng trọ Phường 14, Quận 10',
          extra: 'Đang hiển thị · 3.200.000 đ/tháng',
        },
      ],
      attachments: [],
      messages: [
        {
          from: 'dwell',
          at: '2026-10-12T09:30:00+07:00',
          text: 'Giá hiển thị đã được cập nhật theo giá bạn lưu. Nếu còn thấy giá cũ, bạn tải lại trang để xóa bộ nhớ tạm của trình duyệt.',
        },
      ],
      satisfaction: {
        rating: 'satisfied',
        comment: '',
        at: '2026-10-12T10:00:00+07:00',
      },
      events: [
        {
          at: '2026-10-10T10:05:00+07:00',
          label: 'Bạn gửi phản hồi',
        },
        {
          at: '2026-10-10T15:40:00+07:00',
          label: 'DWELL tiếp nhận',
        },
        {
          at: '2026-10-12T09:30:00+07:00',
          label: 'DWELL đánh dấu đã giải quyết',
        },
      ],
    },
  ],
};
