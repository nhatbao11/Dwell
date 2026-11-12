'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSavedRentals } from '@/features/rentals/components/state/SavedDataProvider';
import { useRef, useState } from 'react';
import {
  House,
  CalendarDays,
  MessageSquare,
  CreditCard,
  Settings,
  ShieldAlert,
  Ellipsis,
  CheckCircle2,
  FileText,
} from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { Panel, DetailRows, WorkspaceDialog, WorkspaceField } from '@/components/ui/WorkspaceUI';
import { useToast } from '@/components/providers/ToastProvider';
import { useFeedback } from './FeedbackProvider';
import { CATEGORY_HINTS, FEEDBACK_CATEGORIES, feedbackDate } from '../config';
import { FeedbackStatus } from './FeedbackStatus';
const icons = {
  listing: House,
  appointment: CalendarDays,
  contact: MessageSquare,
  transaction: CreditCard,
  account: Settings,
  review: MessageSquare,
  safety: ShieldAlert,
  other: Ellipsis,
};
export function FeedbackForm({ basePath }: { basePath: string }) {
  const params = useSearchParams();
  return <FeedbackFormContent key={`${basePath}-${params}`} basePath={basePath} />;
}
function FeedbackFormContent({ basePath }: { basePath: string }) {
  const params = useSearchParams();
  const { notify } = useToast();
  const isLandlord = basePath.startsWith('/landlord');
  const { catalog } = useSavedRentals();
  const roomParam = params.get('room') ?? '';
  const roomTitleParam = params.get('roomTitle') ?? '';
  const contextRoom = catalog.find((r) => r.id === roomParam)?.listing;
  const { create, records, references: storedReferences } = useFeedback();
  const references =
    roomParam && !storedReferences.some((r) => r.id === roomParam)
      ? [
          {
            type: 'LISTING',
            id: roomParam,
            name: contextRoom?.title || roomTitleParam || 'Tin đăng báo cáo',
            extra: 'Tin đang xem',
            href: `/rooms/${roomParam}`,
          },
          ...storedReferences,
        ]
      : storedReferences;
  const initialCategory = params.get('category') ?? '';
  const [category, setCategory] = useState(
      Object.hasOwn(FEEDBACK_CATEGORIES, initialCategory) ? initialCategory : '',
    ),
    [reference, setReference] = useState(roomParam || contextRoom?.id || ''),
    [subject, setSubject] = useState((params.get('subject') ?? '').slice(0, 150)),
    [description, setDescription] = useState(''),
    [expected, setExpected] = useState(''),
    [external, setExternal] = useState(''),
    [consent, setConsent] = useState(false),
    [submitting, setSubmitting] = useState(false),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [created, setCreated] = useState(''),
    [resetOpen, setResetOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null),
    sending = useRef(false);
  const selected = records.find((f) => f.id === created);
  const relevant = references.filter((r) =>
    category === 'account'
      ? r.type === 'FEATURE'
      : category === 'listing'
        ? r.type === 'LISTING'
        : category === 'contact'
          ? r.type === 'CONVERSATION'
          : !['review', 'other'].includes(category) && r.type !== 'FEATURE',
  );
  function reset() {
    setCategory('');
    setReference('');
    setSubject('');
    setDescription('');
    setExpected('');
    setExternal('');
    setConsent(false);
    setErrors({});
    setCreated('');
    setResetOpen(false);
  }
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0">
        {selected ? (
          <Panel>
            <div className="space-y-5 p-5">
              <CheckCircle2 size={40} className="text-success" />
              <h2 className="text-xl font-semibold">Đã gửi phản hồi thành công</h2>
              <p className="text-sm text-muted">
                DWELL đã tiếp nhận phản hồi của bạn. Bạn có thể theo dõi tiến độ xử lý và trao đổi
                thêm trong mục Phản hồi của tôi.
              </p>
              <DetailRows
                rows={[
                  ['Feedback ID', selected.id],
                  ['Vai trò gửi', selected.role === 'landlord' ? 'Bên cho thuê' : 'Bên đi thuê'],
                  [
                    'Nhóm phản hồi',
                    FEEDBACK_CATEGORIES[selected.category as keyof typeof FEEDBACK_CATEGORIES],
                  ],
                  ['Tiêu đề', selected.subject],
                  ['Thời gian gửi', feedbackDate(selected.createdAt)],
                  ['Trạng thái', <FeedbackStatus key="status" value={selected.status} />],
                ]}
              />
              <div className="flex flex-wrap gap-2">
                <button className="ws-button" onClick={reset}>
                  Gửi phản hồi khác
                </button>
                <Link className="ws-button ws-button-primary" href={`${basePath}/mine`}>
                  Xem phản hồi của tôi
                </Link>
              </div>
            </div>
          </Panel>
        ) : (
          <Panel
            title="Bạn muốn phản hồi về vấn đề gì?"
            description="Chia sẻ thông tin để DWELL có thể kiểm tra và hỗ trợ bạn."
            action={
              <span className="text-xs text-muted">
                {isLandlord ? 'Khu vực chủ nhà' : 'Khu vực người thuê'}
              </span>
            }
          >
            <form
              ref={form}
              className="space-y-4 p-3.5 sm:space-y-6 sm:p-5"
              noValidate
              onSubmit={async (e) => {
                e.preventDefault();
                if (sending.current) return;
                sending.current = true;
                setSubmitting(true);
                const refs = references.filter((r) => r.id === reference);
                if (category === 'transaction' && external.trim())
                  refs.push({
                    type: 'EXTERNAL_TRANSACTION_DESCRIPTION',
                    id: 'Mô tả bởi người gửi',
                    name: external.trim(),
                    extra: 'Ngoài hệ thống thanh toán của DWELL',
                  });
                const result = await create({
                  category,
                  subject,
                  description,
                  expected,
                  consent,
                  role: isLandlord ? 'landlord' : 'tenant',
                  refs,
                });
                sending.current = false;
                setSubmitting(false);
                setErrors(result.errors);
                if (result.id) {
                  setCreated(result.id);
                  notify({
                    id: `feedback-${result.id}`,
                    tone: 'success',
                    message: 'Đã gửi phản hồi.',
                  });
                  window.scrollTo({ top: 0, behavior: 'instant' });
                } else
                  requestAnimationFrame(() =>
                    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
                  );
              }}
            >
              <fieldset
                tabIndex={-1}
                aria-invalid={Boolean(errors.category)}
                aria-describedby="feedback-category-error"
              >
                <legend className="mb-2.5 text-sm font-semibold sm:mb-3">Nhóm phản hồi *</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {Object.entries(FEEDBACK_CATEGORIES).map(([value, label]) => {
                    const Icon = icons[value as keyof typeof icons];
                    return (
                      <label
                        key={value}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 sm:gap-3 sm:p-3 ${category === value ? 'border-navy bg-info-soft/50' : 'border-border hover:bg-slate-50'}`}
                      >
                        <input
                          className="mt-1 accent-navy"
                          type="radio"
                          name="feedback-category"
                          checked={category === value}
                          onChange={() => {
                            setCategory(value);
                            setReference('');
                            setExternal('');
                          }}
                        />
                        <Icon size={16} className="mt-0.5 shrink-0 sm:mt-1 sm:size-[17px]" />
                        <span className="min-w-0">
                          <strong className="text-[13.5px] font-medium sm:text-sm">{label}</strong>
                          <span className="mt-0.5 block text-xs leading-5 text-muted sm:mt-1">
                            {CATEGORY_HINTS[value as keyof typeof CATEGORY_HINTS]}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {errors.category && (
                  <p id="feedback-category-error" role="alert" className="mt-2 text-xs text-error">
                    {errors.category}
                  </p>
                )}
              </fieldset>
              <div className="rounded-lg border border-border bg-slate-50/60 p-4">
                {!category ? (
                  <p className="text-sm text-muted">
                    Chọn nhóm phản hồi để gắn tin đăng, lịch hẹn hoặc hội thoại liên quan.
                  </p>
                ) : ['review', 'other'].includes(category) ? (
                  <p className="text-sm text-muted">
                    Nhóm này không cần mã tham chiếu. Bạn mô tả vấn đề trong nội dung bên dưới.
                  </p>
                ) : (
                  <WorkspaceField
                    label={category === 'account' ? 'Tính năng gặp lỗi' : 'Đối tượng liên quan'}
                    hint="Không bắt buộc. Chỉ chọn bản ghi liên quan đến nội dung phản hồi."
                  >
                    <select
                      className="ws-input"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                    >
                      <option value="">Không gắn bản ghi</option>
                      {relevant.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.id} · {r.name}
                        </option>
                      ))}
                    </select>
                  </WorkspaceField>
                )}
                {category === 'transaction' && (
                  <div className="mt-4">
                    <WorkspaceField
                      label="Mô tả khoản chuyển ngoài DWELL"
                      hint="DWELL không giữ khoản tiền chuyển trực tiếp cho chủ nhà."
                    >
                      <textarea
                        className="ws-input"
                        rows={3}
                        maxLength={1000}
                        value={external}
                        onChange={(e) => setExternal(e.target.value)}
                      />
                    </WorkspaceField>
                  </div>
                )}
              </div>
              <WorkspaceField
                label="Tiêu đề phản hồi *"
                hint={`${subject.length}/150 · Ghi ngắn gọn vấn đề chính.`}
                error={errors.subject}
              >
                <input
                  className="ws-input"
                  maxLength={150}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </WorkspaceField>
              <WorkspaceField
                label="Mô tả chi tiết *"
                hint={`${description.length}/5.000 · Tối thiểu 20 ký tự. Nêu thời điểm, vấn đề và mong muốn hỗ trợ; không nhập mật khẩu, OTP hoặc thông tin thẻ.`}
                error={errors.description}
              >
                <textarea
                  className="ws-input"
                  rows={7}
                  maxLength={5000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </WorkspaceField>
              <div className="rounded-lg border border-dashed border-border p-4">
                <h3 className="flex items-center gap-2 text-sm font-medium">
                  <FileText size={16} />
                  Hình ảnh hoặc tài liệu minh chứng
                </h3>
                <p className="mt-2 text-xs leading-6 text-muted">
                  Bạn có thể mô tả rõ nội dung minh chứng hoặc đường dẫn hình ảnh liên quan trong ô
                  mô tả chi tiết để đội ngũ kiểm duyệt đối chiếu nhanh hơn.
                </p>
              </div>
              <WorkspaceField
                label="Bạn mong muốn DWELL hỗ trợ như thế nào?"
                hint="Không bắt buộc · tối đa 2.000 ký tự."
                error={errors.expected}
              >
                <textarea
                  className="ws-input"
                  rows={3}
                  maxLength={2000}
                  value={expected}
                  onChange={(e) => setExpected(e.target.value)}
                />
              </WorkspaceField>
              <div>
                <label className="flex items-start gap-3 text-sm leading-6">
                  <input
                    className="mt-1 accent-navy"
                    type="checkbox"
                    checked={consent}
                    aria-invalid={Boolean(errors.consent)}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  Tôi xác nhận thông tin cung cấp là trung thực và đồng ý để DWELL sử dụng nội dung
                  phản hồi nhằm kiểm tra và hỗ trợ xử lý vấn đề.
                </label>
                {errors.consent && (
                  <p role="alert" className="mt-2 text-xs text-error">
                    {errors.consent}
                  </p>
                )}
              </div>
              {errors.session && <Alert tone="error">{errors.session}</Alert>}
              <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:flex-wrap sm:justify-end">
                <button
                  type="button"
                  className="ws-button justify-center"
                  disabled={submitting}
                  onClick={() => setResetOpen(true)}
                >
                  Xóa nội dung
                </button>
                <button
                  className="ws-button ws-button-primary justify-center"
                  disabled={submitting}
                >
                  {submitting ? 'Đang gửi phản hồi…' : 'Gửi phản hồi'}
                </button>
              </div>
            </form>
          </Panel>
        )}
      </div>
      <aside className="space-y-4">
        <Panel title="Thông tin nên có">
          <ul className="space-y-4 p-4 text-sm">
            {(isLandlord
              ? [
                  ['Mã tin đăng hoặc hội thoại', 'Có trong mục Tin đăng và Tin nhắn liên hệ.'],
                  ['Thời điểm xảy ra', 'Ngày, giờ gửi duyệt tin, hẹn xem phòng hoặc trao đổi.'],
                  [
                    'Chi tiết vấn đề',
                    'Nội dung kiểm duyệt, trạng thái tin hoặc hành vi người thuê.',
                  ],
                  ['Mong muốn xử lý', 'Yêu cầu hỗ trợ kiểm tra lại tin đăng hoặc lịch hẹn.'],
                ]
              : [
                  ['Mã tin đăng hoặc lịch hẹn', 'Có trong Đã lưu và Lịch xem phòng.'],
                  ['Thời điểm xảy ra', 'Ngày, giờ xem phòng hoặc trao đổi.'],
                  ['Thông tin không khớp', 'Giá, diện tích, tiện ích hoặc ảnh so với thực tế.'],
                  ['Minh chứng', 'Mô tả rõ ảnh chụp hoặc tài liệu liên quan.'],
                ]
            ).map(([title, body]) => (
              <li key={title}>
                <strong className="font-medium">{title}</strong>
                <p className="mt-1 text-xs leading-5 text-muted">{body}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Đặt cọc và hoàn tiền">
          <p className="p-4 text-xs leading-6 text-muted">
            DWELL chỉ kiểm tra trong phạm vi dữ liệu trên nền tảng. Khoản chuyển trực tiếp cho chủ
            nhà nằm ngoài hệ thống thanh toán của DWELL.
          </p>
        </Panel>
        <Panel title="Phản hồi của tôi">
          <p className="px-4 pt-4 text-sm text-muted">
            Theo dõi tiến độ, đọc câu trả lời và bổ sung thông tin khi cần.
          </p>
          <Link href={`${basePath}/mine`} className="ws-link p-4 text-sm">
            Xem danh sách →
          </Link>
        </Panel>
      </aside>
      {resetOpen && (
        <WorkspaceDialog open title="Xóa nội dung?" onClose={() => setResetOpen(false)}>
          <p className="text-sm text-muted">
            Toàn bộ thông tin bạn vừa nhập trong biểu mẫu sẽ được đặt lại.
          </p>
          <div className="mt-5 flex justify-end gap-2.5">
            <button className="ws-button" onClick={() => setResetOpen(false)}>
              Hủy
            </button>
            <button className="ws-button ws-button-primary" onClick={reset}>
              Xác nhận xóa
            </button>
          </div>
        </WorkspaceDialog>
      )}
    </div>
  );
}
