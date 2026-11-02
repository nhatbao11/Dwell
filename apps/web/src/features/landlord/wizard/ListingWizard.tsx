'use client';
import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Check, ArrowLeft, ArrowRight, Save, Info, Eye, X } from 'lucide-react';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { useLandlord } from '../components/LandlordProvider';
import { StateBadge } from '../components/DashboardUI';
import { LocationStep, PropertyStep, TermsStep } from './PropertySteps';
import { CostsStep } from './CostsStep';
import { MediaStep } from './MediaStep';
import { ReviewStep } from './ReviewStep';
import { DraftPreview } from './DraftPreview';
import {
  createDraft,
  validateStep,
  STEPS,
  type ListingDraft,
  type LocalPhoto,
  type LocalVideo,
} from './model';
import { useDemoSession } from '@/lib/demo-session';
import { PropertyType, type RentalFee } from '@dwell/types';
import type { ManagedRentalPreview } from '../types';
const subscribe = () => () => {};
function storedDraft(key: string, base: ListingDraft) {
  try {
    const raw = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (!raw?.draft) return base;
    const d = { ...base };
    for (const key of Object.keys(base) as (keyof ListingDraft)[]) {
      const value = raw.draft[key];
      if (typeof base[key] === 'string' && typeof value === 'string')
        Object.assign(d, { [key]: value });
      if (typeof base[key] === 'boolean' && typeof value === 'boolean')
        Object.assign(d, { [key]: value });
    }
    for (const key of ['equipment', 'amenities'] as const)
      if (
        Array.isArray(raw.draft[key]) &&
        raw.draft[key].every((v: unknown) => typeof v === 'string')
      )
        d[key] = raw.draft[key];
    if (
      Array.isArray(raw.draft.fees) &&
      raw.draft.fees.length <= 30 &&
      raw.draft.fees.every(
        (v: Record<string, unknown>) =>
          v &&
          ['id', 'name', 'amount', 'unit'].every((k) => typeof v[k] === 'string') &&
          ['FIXED', 'USAGE', 'NEGOTIATED', 'UNKNOWN'].includes(String(v.mode)),
      )
    )
      d.fees = raw.draft.fees;
    return d;
  } catch {
    return base;
  }
}
export function ListingWizard() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const params = useSearchParams();
  const { listings } = useLandlord();
  const edit = params.get('edit');
  const entry = listings.find((l) => l.id === edit);
  if (!ready) return <p className="page-container py-12 text-muted">Đang mở bản nháp…</p>;
  if (edit && !entry)
    return (
      <main id="noi-dung" className="page-container py-12">
        <h1 className="section-title">Không tìm thấy tin trong bản xem trước</h1>
        <Link href="/landlord/listings" className="button-outline mt-6">
          Về Tin đăng
        </Link>
      </main>
    );
  return <WizardEditor key={edit || 'new'} room={entry?.room} initialDraft={entry?.draft} />;
}
function WizardEditor({
  room,
  initialDraft,
}: {
  room?: ManagedRentalPreview;
  initialDraft?: ListingDraft;
}) {
  const { setListings, listings, trackMediaUrl } = useLandlord();
  const params = useSearchParams();
  const requested = Number(params.get('step') || 1);
  const step = Number.isInteger(requested) && requested >= 1 && requested <= 7 ? requested : 1;
  const router = useRouter();
  const { session } = useDemoSession();
  const key = `dwell:landlord:draft:${session?.id || 'guest'}:${room?.id || 'new'}`;
  const [draft, setDraft] = useState(() =>
    storedDraft(
      key,
      initialDraft || {
        ...createDraft(room),
        contactName: session?.name || 'Nguyễn Văn H.',
        phone: session?.phone || '',
        email: session?.email || '',
      },
    ),
  );
  const [photos, setPhotos] = useState<(LocalPhoto | null)[]>(() => {
    const availablePhotos =
      room?.gallery.filter((p) => p.src !== '/images/listing-placeholder.svg') || [];
    const living = availablePhotos.filter((p) => p.category === 'LIVING');
    const slots = [
      living[0],
      living[1],
      availablePhotos.find((p) => p.category === 'BATHROOM'),
      availablePhotos.find((p) => p.category === 'KITCHEN'),
      availablePhotos.find((p) => p.category === 'ENTRANCE'),
    ];
    return slots.map((p) =>
      p
        ? {
            src: p.src,
            name: p.alt,
            fingerprint: `existing:${p.src}`,
            width: 0,
            height: 0,
            size: 0,
          }
        : null,
    );
  });
  const [extras, setExtras] = useState<LocalPhoto[]>([]);
  const [video, setVideo] = useState<LocalVideo | null>(null);
  const [cover, setCover] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveStatus, setSaveStatus] = useState('Chưa lưu bản nháp trên thiết bị');
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [preview, setPreview] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const stepNav = useRef<HTMLElement>(null);
  useEffect(() => {
    stepNav.current
      ?.querySelector('[aria-current="step"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  }, [step]);
  const dirty = useRef(false);

  function update<K extends keyof ListingDraft>(field: K, value: ListingDraft[K]) {
    dirty.current = true;
    setDraft((old) => {
      const next = { ...old, [field]: value };
      if (field === 'rent' && next.depositBasis !== 'Số tiền cụ thể')
        next.deposit = String(Number(value) * (next.depositBasis === '2 tháng tiền thuê' ? 2 : 1));
      return next;
    });
    setErrors((old) => {
      const next = { ...old };
      delete next[field];
      if (field === 'fees') draft.fees.forEach((f) => delete next[f.id]);
      return next;
    });
    setFeedback('');
  }
  function save() {
    try {
      const at = new Intl.DateTimeFormat('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Ho_Chi_Minh',
      }).format(new Date());
      sessionStorage.setItem(key, JSON.stringify({ draft, at }));
      setSaveStatus(`Đã lưu trên tab này lúc ${at}`);
      dirty.current = false;
    } catch {
      setSaveStatus(
        'Không thể lưu bản nháp trên trình duyệt này. Giữ trang mở để tránh mất dữ liệu.',
      );
    }
  }
  useEffect(() => {
    if (!dirty.current) return;
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem(key, JSON.stringify({ draft, at: new Date().toISOString() }));
        setSaveStatus('Đã tự lưu trên tab này · chưa gồm tệp ảnh/video');
        dirty.current = false;
      } catch {
        setSaveStatus('Không thể tự lưu. Vui lòng giữ trang mở.');
      }
    }, 30000);
    return () => clearTimeout(timer);
  }, [draft, key]);
  useEffect(() => {
    function beforeLeave(e: BeforeUnloadEvent) {
      if (dirty.current) {
        e.preventDefault();
      }
    }
    window.addEventListener('beforeunload', beforeLeave);
    return () => window.removeEventListener('beforeunload', beforeLeave);
  }, []);
  function go(value: number) {
    const url = new URL(window.location.href);
    url.searchParams.set('step', String(value));
    window.history.replaceState(null, '', url.pathname + url.search);
    setErrors({});
    setFeedback('');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function validate(current: number) {
    const next = validateStep(current, draft, photos, video);
    setErrors(next);
    if (Object.keys(next).length) {
      setFeedback(`Có ${Object.keys(next).length} mục cần kiểm tra ở bước ${current}.`);
      setTimeout(() => {
        formRef.current
          ?.querySelector<HTMLElement>('[role="alert"]')
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 0);
      return false;
    }
    return true;
  }
  function submitPreview() {
    for (let s = 1; s <= 6; s++) {
      const e = validateStep(s, draft, photos, video);
      if (Object.keys(e).length) {
        go(s);
        setErrors(e);
        setFeedback(`Kiểm tra lại bước ${s} trước khi gửi bản mẫu.`);
        return;
      }
    }
    const id = room?.id || `preview-${crypto.randomUUID()}`;
    const base = room || listings[0]?.room;
    if (!base) return;
    const fees: RentalFee[] = draft.fees.map((f) =>
      f.mode === 'UNKNOWN' || f.mode === 'NEGOTIATED'
        ? { name: f.name, kind: 'UNKNOWN', amount: null, unit: f.unit }
        : { name: f.name, kind: f.mode, amount: Number(f.amount), unit: f.unit },
    );
    const next: ManagedRentalPreview = {
      ...base,
      id,
      title: draft.title,
      areaSqm: Number(draft.area),
      basePriceMonthly: Number(draft.rent),
      depositAmount: draft.deposit === '' ? null : Number(draft.deposit),
      maxTenants: Number(draft.maxTenants),
      minimumLeaseMonths: Number(draft.minLease),
      property: {
        ...base.property,
        propertyType:
          draft.type === 'Phòng trọ'
            ? PropertyType.BOARDING_HOUSE
            : draft.type === 'Studio'
              ? PropertyType.MINI_APARTMENT
              : PropertyType.APARTMENT,
        ward: draft.ward,
        district: draft.district,
        province: draft.province,
      },
      typeLabel: draft.type,
      fees,
      description: [draft.description],
      availableFrom:
        draft.availability === 'date'
          ? draft.availableDate
          : draft.availability === 'now'
            ? new Date().toISOString()
            : null,
      updatedAt: new Date().toISOString(),
      furnishingDescription: draft.furnishing,
      depositReturnPolicy: draft.depositPolicy || null,
      image: { src: photos[cover]!.src, alt: draft.title, credit: 'Tệp xem trước trên thiết bị' },
      gallery: photos.map((p, i) => ({
        id: `preview-photo-${i}`,
        src: p!.src,
        alt: draft.title,
        credit: 'Tệp trên thiết bị',
        category: i === 2 ? 'BATHROOM' : i === 3 ? 'KITCHEN' : i === 4 ? 'ENTRANCE' : 'LIVING',
      })),
      advertiser: {
        displayName: draft.contactName,
        roleLabel: draft.poster,
        maskedPhone: null,
        memberSince: null,
        activeListingsCount: null,
      },
    };
    setListings((old) => [
      {
        id,
        room: next,
        draft,
        state: 'pending',
        views: 0,
        ...(draft.fees.some((f) => f.mode === 'UNKNOWN') ? { issue: 'fees' as const } : {}),
      },
      ...old.filter((l) => l.id !== id),
    ]);
    save();
    setSubmitted(true);
    go(7);
  }
  const props = { draft, update, errors };
  const titles = [...STEPS];
  titles[5] = 'Liên hệ và xem lại tin đăng';
  const descriptions = [
    'Chọn đúng loại hình để người thuê tìm thấy tin của bạn. Địa chỉ chi tiết không hiển thị công khai.',
    'Cung cấp diện tích, không gian và tiện ích để người thuê hiểu rõ căn nhà trước khi liên hệ.',
    'Chọn ảnh và video thực tế để người thuê có cái nhìn rõ ràng về căn nhà.',
    'Mỗi khoản cần số tiền và cách tính riêng. Khoản chưa có, chọn Chưa cung cấp thay vì nhập 0.',
    'Thiết lập thời gian nhận phòng, thời hạn thuê và quy định sinh hoạt.',
    'Đây là những gì người thuê sẽ thấy nếu tin được duyệt. Kiểm tra và sửa từng phần trước khi gửi.',
    'Kiểm tra lần cuối. Tin chỉ chuyển sang chờ duyệt trong bản xem trước này.',
  ];
  return (
    <div className="bg-white">
      <header className="border-b border-navy bg-navy text-white">
        <div className="page-container flex min-h-16 flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-4">
            <Link href="/landlord">
              <Image
                src="/brand/logo-reverse.png"
                alt="DWELL — Tổng quan chủ nhà"
                width={80}
                height={36}
                className="h-8 w-auto"
              />
            </Link>
            <span className="border-l border-white/25 pl-4 text-sm text-white/80">
              Đăng tin cho thuê
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={save}
              className="min-h-11 rounded-lg border border-white/30 px-3 text-sm"
            >
              Lưu nháp
            </button>
            <Link
              href="/landlord/listings"
              onClick={save}
              className="text-link text-sm text-white/80"
            >
              <X size={16} />
              Thoát
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1352px] lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-border p-4 lg:border-r lg:border-b-0 lg:p-6">
          <p className="text-caption uppercase tracking-wide text-muted">Tiến độ đăng tin</p>
          <p className="mt-1 text-xl font-semibold text-navy">
            {submitted ? 'Hoàn tất' : `${step} trên 7 bước`}
          </p>
          <nav
            ref={stepNav}
            aria-label="Các bước đăng tin"
            className="mt-4 flex gap-2 overflow-x-auto pb-2 lg:flex-col"
          >
            {STEPS.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-current={step === i + 1 ? 'step' : undefined}
                disabled={submitted}
                onClick={() => go(i + 1)}
                className={`flex min-h-12 shrink-0 items-start gap-3 rounded-lg px-2 py-3 text-left text-sm ${step === i + 1 ? 'bg-[#eef3fa] font-semibold text-navy' : 'text-muted hover:bg-surface'}`}
              >
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-caption ${step === i + 1 ? 'border-navy bg-navy text-white' : 'border-border'}`}
                >
                  {submitted ||
                  (i + 1 < step &&
                    Object.keys(validateStep(i + 1, draft, photos, video)).length === 0) ? (
                    <Check size={13} />
                  ) : (
                    i + 1
                  )}
                </span>
                <span className="hidden lg:block">{label}</span>
                <span className="lg:hidden">{i + 1 === step ? label : ''}</span>
              </button>
            ))}
          </nav>
          <p className="mt-5 hidden rounded-lg bg-surface p-3 text-caption text-muted lg:block">
            Bạn có thể quay lại bất kỳ bước nào. Bản nháp lưu trên tab trình duyệt này, chưa đồng bộ
            tài khoản.
          </p>
        </aside>
        <div className="grid min-w-0 xl:grid-cols-[minmax(0,1fr)_280px]">
          <main id="noi-dung" className="min-w-0 p-4 pb-8 sm:p-8">
            <h1 className="section-title">
              {submitted ? 'Đã gửi tin mẫu để duyệt' : titles[step - 1]}
            </h1>
            <p className="mt-2 text-body text-muted">
              {submitted
                ? 'Mô phỏng thành công. Chưa gửi đến hệ thống kiểm duyệt thật, tin chưa công khai và chưa được xác minh.'
                : descriptions[step - 1]}
            </p>
            {submitted ? (
              <div className="mt-7 space-y-5">
                <div className="rounded-xl border border-border p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-medium text-navy">Trạng thái hiện tại</h2>
                    <StateBadge state="pending" />
                  </div>
                  <p className="mt-4 text-sm text-muted">
                    Tin đã chuyển sang Chờ duyệt trong phiên xem trước. Chưa trừ lượt đăng tin.
                  </p>
                </div>
                <section className="rounded-xl border border-border p-5">
                  <h2 className="font-semibold text-navy">Tiến trình minh họa</h2>
                  <ol className="mt-4 space-y-4 text-sm">
                    <li className="flex gap-3">
                      <Check size={17} className="text-[#027a48]" />
                      Đã ghi nhận tin trong danh sách mẫu
                    </li>
                    <li className="flex gap-3 text-muted">
                      <Info size={17} />
                      Kiểm tra nội dung và ảnh · Chưa có hệ thống duyệt thật
                    </li>
                    <li className="flex gap-3 text-muted">
                      <Eye size={17} />
                      Hiển thị công khai · Chưa bắt đầu
                    </li>
                  </ol>
                </section>
                <div className="flex flex-wrap gap-3">
                  <Link href="/landlord/listings?status=pending" className="button-solid">
                    Xem tin đăng của tôi
                    <ArrowRight size={16} />
                  </Link>
                  <button
                    type="button"
                    className="button-outline"
                    onClick={() => {
                      setSubmitted(false);
                      go(6);
                    }}
                  >
                    Chỉnh sửa tin
                  </button>
                  <Link
                    href="/landlord/listings/new"
                    onClick={() => {
                      sessionStorage.removeItem(key);
                      setDraft(createDraft());
                      setPhotos([null, null, null, null, null]);
                      setVideo(null);
                      setExtras([]);
                      setSubmitted(false);
                      setErrors({});
                      router.replace('/landlord/listings/new');
                    }}
                    className="text-link text-sm text-navy"
                  >
                    Đăng tin khác
                  </Link>
                </div>
              </div>
            ) : (
              <form
                ref={formRef}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (step === 7) submitPreview();
                  else if (validate(step)) go(step + 1);
                }}
                noValidate
                className="mt-7 space-y-7"
              >
                <p
                  role="status"
                  className={
                    feedback
                      ? 'rounded-lg border border-[#f5d7a1] bg-[#fffaeb] p-3 text-sm text-[#b54708]'
                      : 'sr-only'
                  }
                >
                  {feedback}
                </p>
                {step === 1 && <LocationStep {...props} />}
                {step === 2 && <PropertyStep {...props} />}
                {step === 3 && (
                  <MediaStep
                    {...props}
                    photos={photos}
                    setPhotos={setPhotos}
                    extras={extras}
                    setExtras={setExtras}
                    video={video}
                    setVideo={setVideo}
                    cover={cover}
                    setCover={setCover}
                    trackUrl={trackMediaUrl}
                  />
                )}
                {step === 4 && <CostsStep {...props} />}
                {step === 5 && <TermsStep {...props} />}
                {step === 6 && <ReviewStep {...props} photos={photos} onEdit={go} />}
                {step === 7 && (
                  <section className="space-y-4 rounded-xl border border-border p-5">
                    <StateBadge state="draft" />
                    <h2 className="text-lg font-semibold text-navy">
                      {draft.title || 'Tin chưa có tiêu đề'}
                    </h2>
                    <p className="text-sm text-muted">
                      Bấm nút bên dưới để kiểm tra đủ 6 bước và chuyển tin mẫu sang Chờ duyệt. Không
                      gửi dữ liệu lên máy chủ, không trừ lượt đăng và không xác minh nội dung.
                    </p>
                    <button
                      type="button"
                      onClick={() => go(6)}
                      className="text-link text-sm font-medium text-navy"
                    >
                      ← Quay lại xem thông tin
                    </button>
                  </section>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                  <button
                    type="button"
                    className="button-outline"
                    onClick={() => (step > 1 ? go(step - 1) : save())}
                  >
                    {step > 1 ? (
                      <>
                        <ArrowLeft size={16} />
                        Quay lại
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        Lưu nháp
                      </>
                    )}
                  </button>
                  <button type="submit" className="button-solid">
                    {step === 7
                      ? 'Gửi tin mẫu để duyệt'
                      : step === 6
                        ? 'Tiếp tục: Gửi tin để duyệt'
                        : `Tiếp tục: ${STEPS[step]}`}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            )}
          </main>
          <aside className="hidden border-l border-border bg-surface/40 p-5 xl:block">
            <div className="sticky top-5">
              <DraftPreview
                draft={draft}
                photo={photos[cover]}
                step={step}
                photoCount={photos.filter(Boolean).length}
                hasVideo={Boolean(video)}
              />
              <Link href="/landlord/guide" className="text-link mt-4 text-sm font-medium text-navy">
                Xem hướng dẫn đăng tin ↗
              </Link>
            </div>
          </aside>
        </div>
      </div>
      <footer className="border-t border-border bg-white">
        <div className="page-container flex flex-wrap items-center justify-between gap-3 py-4">
          <div>
            <button
              type="button"
              onClick={save}
              className="text-link text-sm font-medium text-navy"
            >
              <Save size={16} />
              Lưu nháp
            </button>
            <p role="status" className="mt-1 text-caption text-muted">
              {saveStatus}
            </p>
            <p className="mt-1 text-caption text-muted">
              Tự lưu sau 30 giây ngừng nhập · tệp ảnh/video chỉ giữ khi trang đang mở.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPreview(true)}
            className="text-link text-sm font-medium text-navy"
          >
            <Eye size={16} />
            Xem trước như người thuê
          </button>
        </div>
      </footer>
      <DialogSurface
        open={preview}
        onClose={() => setPreview(false)}
        labelledBy="draft-preview-title"
      >
        <div className="p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="draft-preview-title" className="text-lg font-semibold text-navy">
              Xem trước tin đăng
            </h2>
            <button
              type="button"
              onClick={() => setPreview(false)}
              className="icon-button"
              aria-label="Đóng xem trước"
            >
              <X size={20} />
            </button>
          </div>
          <DraftPreview draft={draft} photo={photos[cover]} />
        </div>
      </DialogSurface>
    </div>
  );
}
