import { isValidRentalPrice, rentalPriceAmount, normalizeListingFees } from '@dwell/types';
import type { ManagedRentalPreview } from '../types';
export const STEPS = [
  'Loại hình và địa điểm',
  'Thông tin căn nhà',
  'Hình ảnh căn nhà',
  'Tiền thuê và các khoản phí',
  'Liên hệ và xem lại',
];
export const REVIEW_STEP = STEPS.length;
export const DISTRICTS: Record<string, string[]> = {
  'Quận 1': ['Phường Bến Thành', 'Phường Đa Kao', 'Phường Tân Định'],
  'Quận Bình Thạnh': ['Phường 25', 'Phường 14', 'Phường 26'],
  'Quận 7': ['Phường Tân Phong', 'Phường Tân Thuận Đông'],
  'TP. Thủ Đức': ['Phường An Phú', 'Phường Thảo Điền'],
  'Quận 10': ['Phường 14', 'Phường 12'],
};
export const PHOTO_LABELS = [
  'Toàn cảnh căn nhà',
  'Góc đối diện',
  'Nhà vệ sinh',
  'Khu vực bếp hoặc tiện ích',
  'Lối vào hoặc khu vực chung',
];
import type { ListingDraft } from '@dwell/types';
export type { ListingDraft, DraftFee, FeeMode } from '@dwell/types';
export interface LocalPhoto {
  fingerprint: string;
  assetId?: string;
  file?: File;
  src: string;
  name: string;
  width: number;
  height: number;
  size: number;
}
export interface LocalVideo {
  validationError?: string;
  assetId?: string;
  file?: File;
  src: string;
  name: string;
  seconds: number;
  size: number;
  width: number;
  height: number;
}
export const EQUIPMENT_OPTIONS = [
  'Máy lạnh',
  'Quạt',
  'Giường',
  'Nệm',
  'Tủ quần áo',
  'Bàn làm việc',
  'Tủ lạnh',
  'Máy giặt',
  'Máy nước nóng',
  'Bếp nấu',
  'Máy hút mùi',
  'Sofa',
];
export const BASIC_EQUIPMENT = ['Máy lạnh', 'Tủ lạnh', 'Bếp nấu'];

export function withListingTitleType(title: string, type: string) {
  if (!type) return title;
  const body = title
    .replace(/^(?:Phòng trọ|Studio|Căn hộ dịch vụ|Căn hộ|Villa|Biệt thự)(?:\s*-\s*|\s+|$)/u, '')
    .trim();
  return `${type} - ${body}`;
}

export function hasStructuredListingTitle(title: string, type: string) {
  const parts = title.split(' - ').map((part) => part.trim());
  return parts.length === 3 && parts[0] === type && parts.every(Boolean);
}

const feeNames = ['Phí quản lý', 'Điện', 'Nước', 'Internet', 'Gửi xe máy'];
export function createDraft(room?: ManagedRentalPreview): ListingDraft {
  return {
    type: room?.typeLabel || '',
    province: 'Thành phố Hồ Chí Minh',
    latitude: undefined,
    longitude: undefined,
    locationConfirmed: false,
    district: room?.property.district || '',
    ward: room?.property.ward || '',
    address: '',
    poster: room?.advertiser?.roleLabel || '',
    title: room?.title || '',
    area: room ? String(room.areaSqm) : '',
    bedrooms: '',
    loft: 'Không',
    loftArea: '',
    bathroom: 'Riêng',
    kitchen: 'Riêng',
    balcony: 'Không',
    window: 'Có',
    furnishing:
      room?.furnishingDescription === 'Đầy đủ nội thất' ? 'Đầy đủ nội thất' : 'Nội thất cơ bản',
    equipment: room
      ? room.amenities.flatMap((v) =>
          v === 'air_conditioner' ? ['Máy lạnh'] : v === 'washing_machine' ? ['Máy giặt'] : [],
        )
      : [...BASIC_EQUIPMENT],
    amenities: (room?.amenities || []).flatMap((v) =>
      v === 'wifi'
        ? ['Wifi/Internet']
        : v === 'parking'
          ? ['Chỗ để xe máy']
          : v === 'elevator'
            ? ['Thang máy']
            : [],
    ),
    entrance: 'Riêng',
    curfew: 'Tự do giờ giấc',
    curfewNote: '',
    closeTime: '23:00',
    openTime: '06:00',
    pets: 'Cần trao đổi trước',
    petsNote: '',
    cooking: 'Có',
    availability: room?.availableFrom ? 'date' : 'now',
    availableDate: room?.availableFrom?.slice(0, 10) || '',
    description: room?.description.join('\n\n') || '',
    rent: room
      ? room.basePriceMonthly === null
        ? room.priceLabel || 'Thương lượng'
        : String(room.basePriceMonthly)
      : '',
    fees: (() => {
      const used = new Set<string>();
      const rows = feeNames.map((name, i) => {
        const lookup = i === 4 ? 'gửi xe' : name.toLowerCase();
        const fee = room?.fees.find((f) => f.name.toLowerCase().includes(lookup));
        if (fee) used.add(fee.name);
        const unit = fee?.unit || '';
        return {
          id: `fee-${i}`,
          name: fee?.name || name,
          amount: fee?.amount == null ? '' : String(fee.amount),
          unit: unit.includes('kWh')
            ? 'đ/kWh'
            : unit.includes('m³')
              ? 'đ/m³'
              : unit.includes('người')
                ? 'đ/người/tháng'
                : unit.includes('xe')
                  ? 'đ/xe/tháng'
                  : i === 1
                    ? 'đ/kWh'
                    : i === 2
                      ? 'đ/m³'
                      : i === 4
                        ? 'đ/xe/tháng'
                        : 'đ/tháng',
          mode: fee?.kind || ('UNKNOWN' as const),
        };
      });
      for (const [i, fee] of (room?.fees || []).entries())
        if (!used.has(fee.name))
          rows.push({
            id: `extra-${i}`,
            name: fee.name,
            amount: fee.amount == null ? '' : String(fee.amount),
            unit: fee.unit.includes('kWh') ? 'đ/kWh' : 'đ/tháng',
            mode: fee.kind,
          });
      return rows;
    })(),
    deposit: room?.depositAmount == null ? '' : String(room.depositAmount),
    depositBasis: 'Số tiền cụ thể',
    depositPolicy: room?.depositReturnPolicy || '',
    minLease: room ? String(room.minimumLeaseMonths) : '6',
    contractMonths: '12',
    renewal: 'Có thể gia hạn theo thỏa thuận',
    noticeDays: '30',
    maxTenants: room ? String(room.maxTenants) : '1',
    visitors: '',
    smoking: 'Không hút thuốc trong căn nhà',
    noise: 'Tuân thủ nội quy chung',
    quietStart: '22:00',
    quietEnd: '06:00',
    otherRules: '',
    contactName: '',
    phone: '',
    email: '',
    mediaConsent: false,
    consent: false,
  };
}
export function fixedPreview(draft: ListingDraft) {
  return (
    (rentalPriceAmount(draft.rent) ?? 0) +
    normalizeListingFees(draft.fees)
      .filter((f) => f.mode === 'FIXED' && f.unit.includes('tháng'))
      .reduce((sum, f) => sum + Number(f.amount || 0), 0)
  );
}
export function validateStep(
  step: number,
  d: ListingDraft,
  photos: (LocalPhoto | null)[],
  video: LocalVideo | null,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const need = (key: keyof ListingDraft, label: string) => {
    if (!String(d[key]).trim()) errors[key] = label;
  };
  if (step === 1) {
    need('type', 'Chọn loại hình.');
    need('province', 'Chọn tỉnh/thành phố.');
    if (d.address.trim().length < 5)
      errors.address = 'Nhập địa chỉ chi tiết (số nhà, tên đường hoặc thôn/ấp).';
    need('ward', 'Chọn phường/xã.');
    if (
      d.locationConfirmed !== true ||
      !Number.isFinite(d.latitude) ||
      !Number.isFinite(d.longitude) ||
      d.latitude! < 7 ||
      d.latitude! > 24 ||
      d.longitude! < 100 ||
      d.longitude! > 118
    )
      errors.location = 'Chọn và xác nhận vị trí căn trọ trên bản đồ trong khu vực Việt Nam.';

    need('poster', 'Chọn tư cách người đăng tin.');
  }
  if (step === 2) {
    if (d.title.trim().length < 15 || d.title.length > 100)
      errors.title = 'Tiêu đề cần từ 15 đến 100 ký tự.';
    else if (!hasStructuredListingTitle(d.title, d.type))
      errors.title = `Nhập đúng mẫu: ${d.type || 'Loại hình'} - Đặc điểm nổi bật - Khu vực.`;
    if (!Number.isFinite(Number(d.area)) || Number(d.area) <= 0)
      errors.area = 'Nhập diện tích lớn hơn 0.';
    if (
      ['Căn hộ', 'Căn hộ dịch vụ', 'Villa', 'Biệt thự'].includes(d.type) &&
      (!Number.isInteger(Number(d.bedrooms)) || Number(d.bedrooms) < 1 || Number(d.bedrooms) > 100)
    )
      errors.bedrooms = 'Nhập số phòng ngủ từ 1 đến 100.';
    if (d.loft === 'Có' && (!(Number(d.loftArea) > 0) || Number(d.loftArea) > Number(d.area)))
      errors.loftArea = 'Diện tích gác phải lớn hơn 0 và không vượt diện tích sử dụng.';
    if (d.description.trim().length < 50) errors.description = 'Mô tả cần ít nhất 50 ký tự.';
    const contact = /(?:\+?84|0)(?:[\s.-]*\d){8,10}|https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i;
    for (const field of ['title', 'description'] as const)
      if (contact.test(d[field]))
        errors[field] =
          'Không nhập số điện thoại, email hoặc đường dẫn ở đây. Dùng mục liên hệ tại bước 5.';
  }
  if (step === 3) {
    if (photos.some((p) => !p)) errors.photos = 'Bổ sung đủ 5 góc chụp bắt buộc.';
    if (video?.validationError) errors.video = video.validationError;
    if (!d.mediaConsent)
      errors.mediaConsent = 'Xác nhận quyền sử dụng và tính thực tế của ảnh, video.';
  }
  if (step === 4) {
    if (!isValidRentalPrice(d.rent))
      errors.rent = 'Nhập tiền thuê hoặc ghi Thương lượng / Liên hệ.';
    if (d.deposit !== '' && (!Number.isFinite(Number(d.deposit)) || Number(d.deposit) < 0))
      errors.deposit = 'Tiền cọc phải là số không âm.';
    normalizeListingFees(d.fees).forEach((f) => {
      if (!f.name.trim()) errors[f.id] = 'Nhập tên khoản phí.';
      else if (
        (f.mode === 'FIXED' || f.mode === 'USAGE') &&
        (f.amount.trim() === '' || !Number.isFinite(Number(f.amount)) || Number(f.amount) < 0)
      )
        errors[f.id] = 'Nhập số tiền không âm hoặc chọn Chưa cung cấp.';
    });
  }
  if (step === 2) {
    if (d.availability === 'date' && !d.availableDate)
      errors.availableDate = 'Chọn ngày có thể nhận phòng.';
  }
  if (step === 2) {
    const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    if (d.curfew === 'Có quy định giờ giấc') {
      if (!validTime.test(d.closeTime))
        errors.closeTime = 'Nhập giờ đóng cửa theo định dạng HH:mm (00:00–23:59).';
      if (!validTime.test(d.openTime))
        errors.openTime = 'Nhập giờ mở cửa theo định dạng HH:mm (00:00–23:59).';
    }
    if (d.noise === 'Có khung giờ hạn chế') {
      if (!validTime.test(d.quietStart))
        errors.quietStart = 'Nhập giờ bắt đầu theo định dạng HH:mm (00:00–23:59).';
      if (!validTime.test(d.quietEnd))
        errors.quietEnd = 'Nhập giờ kết thúc theo định dạng HH:mm (00:00–23:59).';
    }
    if (!Number.isInteger(Number(d.minLease)) || Number(d.minLease) < 1 || Number(d.minLease) > 120)
      errors.minLease = 'Nhập thời hạn thuê từ 1 đến 120 tháng.';
    if (
      !Number.isInteger(Number(d.contractMonths)) ||
      Number(d.contractMonths) < 1 ||
      Number(d.contractMonths) > 120
    )
      errors.contractMonths = 'Nhập thời hạn hợp đồng từ 1 đến 120 tháng.';
    if (Number(d.contractMonths) < Number(d.minLease))
      errors.contractMonths = 'Hợp đồng không ngắn hơn thời hạn thuê tối thiểu.';
    if (!Number.isInteger(Number(d.maxTenants)) || Number(d.maxTenants) < 1)
      errors.maxTenants = 'Nhập số người ở tối đa từ 1 trở lên.';
  }
  if (step === REVIEW_STEP) {
    if (d.contactName.trim().length < 2) errors.contactName = 'Nhập tên người liên hệ.';
    if (!/^(0[35789]\d{8}|\+84[35789]\d{8})$/.test(d.phone.replace(/[\s.-]/g, '')))
      errors.phone = 'Nhập số điện thoại Việt Nam hợp lệ.';
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))
      errors.email = 'Email chưa đúng định dạng.';
    if (!d.consent) errors.consent = 'Xác nhận thông tin và quyền cho thuê trước khi tiếp tục.';
  }
  return errors;
}

const STEP_ERROR_SUMMARY: Record<string, string> = {
  type: 'chọn loại hình căn nhà',
  province: 'chọn tỉnh/thành phố',
  ward: 'chọn phường/xã',
  address: 'điền địa chỉ số nhà, tên đường',
  location: 'xác nhận ghim vị trí trên bản đồ',
  poster: 'chọn tư cách người đăng',
  title: 'nhập tiêu đề 15–100 ký tự hợp lệ',
  area: 'nhập diện tích sử dụng',
  bedrooms: 'chọn số phòng ngủ',
  loftArea: 'kiểm tra diện tích gác',
  description: 'nhập mô tả ít nhất 50 ký tự hợp lệ',
  availableDate: 'chọn ngày có thể nhận phòng',
  photos: 'tải đủ 5 góc ảnh bắt buộc',
  video: 'thêm video thực tế đạt chuẩn',
  mediaConsent: 'xác nhận ảnh và video thực tế',
  rent: 'nhập tiền thuê hàng tháng',
  deposit: 'kiểm tra tiền đặt cọc',
  closeTime: 'nhập đúng giờ đóng cửa (HH:mm)',
  openTime: 'nhập đúng giờ mở cửa (HH:mm)',
  quietStart: 'nhập đúng giờ bắt đầu hạn chế tiếng ồn',
  quietEnd: 'nhập đúng giờ kết thúc hạn chế tiếng ồn',
  minLease: 'kiểm tra thời hạn thuê tối thiểu',
  contractMonths: 'kiểm tra thời hạn hợp đồng',
  maxTenants: 'nhập số người ở tối đa',
  contactName: 'nhập họ tên liên hệ',
  phone: 'kiểm tra số điện thoại liên hệ',
  email: 'kiểm tra định dạng email',
  consent: 'tích xác nhận thông tin trước khi gửi',
};

export function summarizeStepErrors(step: number, errors: Record<string, string>): string {
  const keys = Object.keys(errors);
  if (!keys.length) return '';
  const firstKey = keys[0];
  const firstMessage = errors[firstKey] || '';
  const action =
    (firstKey === 'title' || firstKey === 'description') && firstMessage.includes('Không nhập')
      ? 'bỏ SĐT, email hoặc liên kết khỏi nội dung'
      : STEP_ERROR_SUMMARY[firstKey] || 'hoàn thiện thông tin khoản phí';
  if (keys.length === 1) {
    return `Bước ${step}: Vui lòng ${action}.`;
  }
  return `Bước ${step} còn ${keys.length} mục: Cần ${action}…`;
}
