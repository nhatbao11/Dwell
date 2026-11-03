import 'server-only';
import { AppointmentStatus } from '@dwell/types';
import type { AdminPreviewData } from '../types';
import type {
  OperationsData,
  ServiceOrder,
  InvoiceRequest,
  ServicePackage,
} from '../operations-types';
import { emptyPackage } from '../operations-config';

export function createOperationsData(data: AdminPreviewData): OperationsData {
  const names = [
    'Gói đăng tin Cơ bản',
    'Gói đăng tin Tiết kiệm',
    'Gói tin nổi bật 7 ngày',
    'Gói quản lý nhiều tin',
    'Gói đăng tin thử nghiệm',
    'Gói chủ nhà chuyên nghiệp',
    'Hỗ trợ tìm phòng',
    'Tư vấn thuê nhà 1-1',
    'Hỗ trợ sau thuê',
    '3 lượt đăng miễn phí',
    'Tư vấn nâng cao',
    'Quản lý tòa nhà',
  ];
  const prices = [
    500000, 1000000, 300000, 2400000, 0, 3500000, 200000, 500000, 150000, 0, 800000, 5000000,
  ];
  const packages: ServicePackage[] = names.map((name, i) => ({
    ...emptyPackage(),
    id: `SVC-PKG-${String(101 + i).padStart(4, '0')}`,
    name,
    reference: [
      'BASIC-5',
      'SAVE-12',
      'FEAT-7',
      'MULTI-30',
      'TRIAL-2',
      'PRO-50',
      'FIND-1',
      'ADV-1',
      'AFTER-30',
      'FREE-3',
      'ADV-PLUS',
      'BUILDING',
    ][i],
    audience: [6, 7, 8, 10].includes(i) ? 'tenant' : 'landlord',
    group: [6, 7, 8, 10].includes(i)
      ? ['Tìm phòng', 'Tư vấn thuê nhà', 'Hỗ trợ sau thuê', 'Tư vấn thuê nhà'][
          [6, 7, 8, 10].indexOf(i)
        ]
      : i === 2
        ? 'Tin nổi bật'
        : i === 3 || i === 5 || i === 11
          ? 'Quản lý nhiều tin'
          : 'Đăng tin',
    price: prices[i],
    free: prices[i] === 0,
    duration: [30, 90, 30, 180, 14, 365, 30, 30, 60, 0, 60, 365][i],
    startsOn: '2026-09-01',
    benefits: [
      {
        id: `b-${i}`,
        kind: [6, 7, 10].includes(i)
          ? 'consultation'
          : i === 8
            ? 'support'
            : i === 2
              ? 'featured'
              : 'listing',
        quantity: [5, 12, 5, 30, 2, 50, 2, 3, 3, 3, 5, 100][i],
        days: i === 2 ? 7 : 30,
        condition: '',
        description: '',
      },
    ],
    once: i === 9,
    status: [3, 8, 11].includes(i) ? 'draft' : [4, 5, 10].includes(i) ? 'stopped' : 'active',
  }));
  const subscriptions = Array.from({ length: 20 }, (_, i) => {
    const p = packages[i % 3];
    const createdAt =
      i >= 14 && i < 16
        ? '2026-07-01T09:00:00+07:00'
        : `2026-10-${String(10 + i).padStart(2, '0')}T09:00:00+07:00`;
    return {
      id: `SUB-${String(701 + i).padStart(6, '0')}`,
      userId: data.users[[6, 7, 3, 1, 8, 5][i % 6]].id,
      packageId: p.id,
      packageName: p.name,
      price: p.price,
      createdAt,
      startsAt: i >= 16 ? null : createdAt,
      endsAt:
        i >= 16 ? null : new Date(Date.parse(createdAt) + p.duration * 86400000).toISOString(),
      status: i >= 16 ? ('pending' as const) : i >= 14 ? ('expired' as const) : ('active' as const),
      benefits: p.benefits.map((b) => ({ ...b })),
      remaining: Math.max(0, p.benefits[0].quantity - (i % 4)),
    };
  });
  const payment: ServiceOrder['payment'][] = [
    'paid',
    'paid',
    'verifying',
    'reconcile',
    'paid',
    'pending',
    'reconcile',
    'paid',
    'paid',
    'expired',
    'reconcile',
    'paid',
    'paid',
    'pending',
    'reconcile',
  ];
  const orders: ServiceOrder[] = payment.map((state, i) => {
    const p = packages[i % 3];
    const createdAt = `2026-${i < 3 ? '11-02' : i < 9 ? '11-01' : '10-' + String(31 - (i - 9)).padStart(2, '0')}T${String(9 + (i % 12)).padStart(2, '0')}:24:00+07:00`;
    return {
      id: `ORD-2026-${i < 9 ? '1102' : '1030'}-${String(148 - i).padStart(4, '0')}`,
      paymentId: `PAY-${String(148 - i).padStart(6, '0')}`,
      userId: data.users[[7, 8, 5, 3, 1, 6][i % 6]].id,
      packageId: p.id,
      packageName: p.name,
      amount: p.price,
      received:
        state === 'paid'
          ? p.price
          : state === 'reconcile'
            ? i === 3
              ? p.price + 100000
              : p.price
            : null,
      refunded: i === 12 ? 100000 : 0,
      createdAt,
      paidAt: state === 'paid' ? createdAt : null,
      payment: state,
      activation:
        i === 4
          ? 'error'
          : i === 7
            ? 'processing'
            : state === 'paid'
              ? 'active'
              : state === 'expired'
                ? 'none'
                : 'pending',
      method: 'Chuyển khoản QR',
      issue:
        i === 4
          ? 'Đã thanh toán nhưng kích hoạt lỗi'
          : state === 'reconcile'
            ? [
                'Sai số tiền',
                'Không khớp mã tham chiếu',
                'Giao dịch trùng',
                'Chưa xác minh được giao dịch',
              ][[3, 6, 10, 14].indexOf(i)]
            : null,
      handling: i === 3 ? 'Đang kiểm tra' : i === 4 ? 'Chuyển xử lý chuyên trách' : 'Chưa xử lý',
    };
  });
  const issuance: InvoiceRequest['issuance'][] = [
    'scheduled',
    'sending',
    'unissued',
    'unissued',
    'waiting',
    'issued',
    'issued',
    'error',
    'unissued',
    'unissued',
    'issued',
    'unissued',
  ];
  const invoices: InvoiceRequest[] = issuance.map((state, i) => {
    const o = orders[[0, 1, 3, 14, 7, 8, 11, 12, 2, 9, 4, 10][i]];
    return {
      id: `INV-REQ-${o.id.slice(4)}`,
      orderId: o.id,
      userId: o.userId,
      amount: o.amount,
      createdAt: o.createdAt,
      expectedAt:
        o.payment === 'paid' ? new Date(Date.parse(o.paidAt!) + 7200000).toISOString() : null,
      issuedAt:
        state === 'issued' ? new Date(Date.parse(o.createdAt) + 10800000).toISOString() : null,
      issuance: state,
      buyer: i % 4 === 0 ? 'business' : 'individual',
      issue: [0, 3, 4, 6, 7, 8, 9, 10, 11].includes(i)
        ? [
            'Có yêu cầu chỉnh sửa',
            'Phát hành lỗi',
            'Quá thời hạn xử lý',
            'Cần điều chỉnh hoặc thay thế',
            'API không phản hồi',
            'Thiếu thông tin người mua',
          ][i % 6]
        : null,
      priority: i === 7 ? 'high' : i % 2 ? 'normal' : 'low',
      handling: i % 2 ? 'Đang xử lý' : 'Chờ xử lý',
      correction: i === 0 ? 'pending' : i === 6 ? 'processing' : 'none',
      provider: i % 3 ? 'system' : 'manual',
    };
  });
  const care = data.appointments.map((a, i) => ({
    appointmentId: a.id,
    createdAt: new Date(
      Math.min(Date.parse(a.scheduledAt) - 3 * 86400000, Date.parse(data.snapshot) - 86400000),
    ).toISOString(),
    occurredAt: a.status === AppointmentStatus.COMPLETED ? a.scheduledAt : null,
    outcome: (a.status !== AppointmentStatus.COMPLETED
      ? 'unknown'
      : i % 7 === 0
        ? 'success'
        : i % 5 === 0
          ? 'unsuccessful'
          : 'unknown') as 'success' | 'unsuccessful' | 'unknown',
    assignee: i % 3 ? 'Lê Quốc Bảo' : '',
    done: a.status === AppointmentStatus.COMPLETED && i > 0 && i % 4 === 0,
  }));
  return { packages, subscriptions, orders, invoices, care, events: [], reviews: {} };
}
